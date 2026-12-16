import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { Server } from 'socket.io'
import { io as connect } from 'socket.io-client'
import { take } from '../server/deal.mjs'
import { attachRooms } from '../server/rooms.mjs'

// Each device has its own connection and sees only its own server projection.
async function setup(t, game) {
  const server = createServer()
  // Keep the transport alive while the game clock jumps past room expiration.
  const io = new Server(server, { pingInterval: 30 * 60_000 })
  attachRooms(io)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const clients = []
  t.after(async () => {
    const closing = clients.filter(p => p.connected).map(p => once(p.io.engine.transport.ws, 'close'))
    for (const socket of clients) socket.disconnect()
    await io.close()
    await Promise.all(closing)
  })

  function device() {
    const socket = connect(`http://127.0.0.1:${server.address().port}`, {
      forceNew: true, reconnection: false, transports: ['websocket'],
    })
    clients.push(socket)
    socket.on('state', view => { socket.view = view })
    socket.act = (type, data) => socket.timeout(2000).emitWithAck('action', { type, ...data })
    socket.wait = async predicate => {
      await t.waitFor(() => assert.ok(socket.view && predicate(socket.view)), { interval: 3 })
      return socket.view
    }
    socket.send = async (type, data) => {
      const reply = await socket.act(type, data)
      assert.equal(reply.ok, true, reply.error)
      return reply
    }
    socket.answer = value => socket.send('answer', { round: socket.view.round, value })
    return socket
  }
  const host = device()
  const { code, token } = await host.send('create', { game })
  await host.wait(r => r.phase === 'lobby')
  async function join(name) {
    const p = device()
    p.credentials = await p.send('join', { code: code.toLowerCase(), name, avatar: 0 })
    await p.wait(r => r.me !== 'host')
    return p
  }
  return { host, code, token, device, join, io }
}

test('room controls are host-only, names unique, removed credentials invalid and sessions recoverable', async t => {
  const { host, code, token, device, join } = await setup(t, 'quiz')
  assert.match(code, /^[A-Z]{4}$/)
  assert.equal((await host.act('start')).ok, false)
  const a = await join('Ari')
  const b = device()
  for (const args of [
    { code, name: ' ari ', avatar: 2 },
    { code, name: '  ', avatar: 1 },
    { code, name: 'Bo', avatar: -1 },
    { code: '0000', name: 'Bo', avatar: 1 },
  ]) assert.equal((await b.act('join', args)).ok, false)
  assert.equal((await b.act('resume', { code, token: 'wrong' })).ok, false)
  for (const type of ['kick', 'start', 'lobby', 'next', 'end']) {
    assert.equal((await a.act(type, { id: a.view.me })).ok, false)
  }
  const original = a.view.me
  const replaced = once(a, 'closed')
  await b.send('resume', a.credentials)
  await replaced
  await b.wait(r => r.me === original)
  assert.equal((await a.act('leave')).ok, false)
  b.disconnect()
  await host.wait(r => r.players.length === 1 && !r.players[0].connected)
  await a.send('resume', a.credentials)
  host.disconnect()
  const restored = device()
  await restored.send('resume', { code, token })
  await restored.wait(r => r.me === 'host' && r.players[0].connected)
  const kicked = once(a, 'closed')
  await restored.send('kick', { id: original })
  await kicked
  assert.equal((await a.act('resume', a.credentials)).ok, false)
  const c = await join('Ari')
  await c.send('leave')
  assert.equal((await c.act('resume', c.credentials)).ok, false)
  const d = await join('Ari')
  const ended = once(d, 'closed')
  await restored.send('end')
  await ended
  assert.equal((await d.act('resume', d.credentials)).ok, false)
})

test('only the host can switch lobby games, retaining code, seats and the current game’s unused cards', async t => {
  const { host, code, join } = await setup(t, 'quiz')
  const a = await join('Ari')
  const b = await join('Bo')
  assert.equal((await a.act('game', { game: 'likely' })).ok, false)
  assert.equal((await host.act('game', { game: 'invalid' })).ok, false)
  await host.send('start')
  const first = await a.wait(r => r.phase === 'play')
  assert.equal((await host.act('game', { game: 'draw' })).ok, false)
  await host.send('lobby')
  await a.wait(r => r.phase === 'lobby')
  await host.send('game', { game: 'quiz' })
  await host.send('start')
  const second = await a.wait(r => r.phase === 'play')
  assert.notEqual(first.prompt, second.prompt)
  await host.send('lobby')
  await host.send('game', { game: 'likely' })
  await b.wait(r => r.game === 'likely' && r.total === 5 && r.code === code)
  await host.send('start')
  await a.wait(r => r.phase === 'play' && r.game === 'likely')
  assert.match(a.view.prompt, /^Who’s most likely/)
  assert.equal(a.view.choices, undefined)
  await host.send('lobby')
  await host.send('game', { game: 'draw' })
  await host.send('start')
  await b.wait(r => r.phase === 'play' && r.game === 'draw')
  assert.equal(b.view.total, 2)
  assert.deepEqual(b.view.players.map(p => p.id), [first.me, b.view.me])
})

test('quiz hides answers, scores each round once, finishes, and resets for replay', async t => {
  const { host, join, device, code } = await setup(t, 'quiz')
  const a = await join('Ari')
  const b = await join('Bo')
  await host.send('start')
  const questions = new Set()
  let score = 0
  for (let round = 1; round <= 7; round++) {
    const isRound = r => r.phase === 'play' && r.round === round
    const view = await host.wait(isRound)
    await a.wait(isRound)
    await b.wait(isRound)
    assert.equal(view.total, 7)
    assert.ok(view.endAt > view.serverNow)
    const [card] = take({ game: 'quiz' }, 1, q => q.question === view.prompt)
    const correct = a.view.choices.indexOf(card.choices[card.correct])
    assert.notEqual(correct, -1)
    assert.deepEqual(a.view.choices, view.choices)
    questions.add(view.prompt)
    if (round === 1) {
      const late = device()
      await late.send('join', { code, name: 'Late', avatar: 1 })
      const waiting = await late.wait(r => r.phase === 'waiting')
      assert.equal(waiting.prompt, undefined)
      assert.equal((await late.act('answer', { round, value: correct })).ok, false)
      await late.send('leave')
      assert.equal((await host.act('next')).ok, false)
      assert.equal((await a.act('answer', { round, value: 4 })).ok, false)
    }
    const ack = await a.answer(correct)
    assert.equal(ack.correct, undefined)
    await a.wait(r => r.answer === correct)
    assert.equal((await a.act('answer', { round, value: 0 })).ok, false)
    for (const client of [host, b]) {
      const pending = await client.wait(r => r.players[0].answered)
      for (const key of ['correct', 'fact', 'answer', 'answers', 'token']) assert.equal(key in pending, false)
      assert.equal(pending.players[0].gain, 0)
      assert.equal(pending.players[0].score, score)
    }
    await b.answer((correct + 1) % 4)
    const result = await host.wait(r => r.phase === 'reveal')
    assert.equal(result.correct, correct)
    assert.equal(result.fact, card.fact)
    assert.equal(result.answers[a.view.me], correct)
    assert.ok(result.players[0].gain >= 500 && result.players[0].gain <= 1000)
    score += result.players[0].gain
    assert.equal(result.players[0].score, score)
    assert.equal(result.players[1].score, 0)
    assert.equal((await host.act('reveal')).ok, false)
    await host.send('next')
  }
  assert.equal(questions.size, 7)
  await host.wait(r => r.phase === 'final' && r.players[0].score === score)
  await host.send('start')
  await host.wait(r => r.phase === 'play' && r.round === 1 && r.players[0].score === 0)
  await host.send('lobby')
  await host.wait(r => r.phase === 'lobby' && r.round === 0 && r.players.length === 2)
})

test('voting hides ballots until reveal and rewards all top ties and majority voters', async t => {
  const { host, join } = await setup(t, 'likely')
  const a = await join('Ari')
  assert.equal((await host.act('start')).ok, false)
  const b = await join('Bo')
  const c = await join('Cam')
  await host.send('start')
  await a.wait(r => r.round === 1)
  assert.equal((await a.act('answer', { round: 1, value: 'host' })).ok, false)
  await a.answer(a.view.me)
  await b.wait(r => r.players[0].answered)
  assert.equal(b.view.answer, undefined)
  assert.equal(b.view.answers, undefined)
  await b.answer(a.view.me)
  await c.wait(r => r.round === 1)
  await c.answer(b.view.me)
  await host.wait(r => r.phase === 'reveal')
  assert.deepEqual(host.view.players.map(p => p.score), [500, 500, 0])
  await host.send('next')
  await a.wait(r => r.round === 2)
  assert.equal((await a.act('answer', { round: 1, value: a.view.me })).ok, false)
  await a.answer(b.view.me)
  await b.wait(r => r.round === 2)
  await b.answer(c.view.me)
  await host.send('reveal')
  await host.wait(r => r.round === 2 && r.phase === 'reveal')
  assert.deepEqual(host.view.players.map(p => p.gain), [500, 500, 0])
})

test('drawing restricts ink to the drawer, restores the canvas, conceals correct guesses and rotates turns', async t => {
  const { host, join, device } = await setup(t, 'draw')
  const phones = await Promise.all(['Ari', 'Bo', 'Cam'].map(join))
  await host.send('start')
  await Promise.all(phones.map(p => p.wait(r => r.phase === 'play')))
  const artist = phones.find(p => p.view.me === p.view.drawer)
  const [a, b] = phones.filter(p => p !== artist)
  const word = artist.view.word
  assert.ok(word)
  assert.equal(a.view.word, undefined)
  assert.equal(host.view.word, undefined)
  assert.equal((await artist.act('answer', { round: 1, value: word })).ok, false)
  const stroke = { color: '#AAbbee', size: 12, points: [[10, 15]] }
  const event = { op: 'start', stroke }
  a.emit('ink', { ...event, stroke: { ...stroke, size: 3 } })
  artist.emit('ink', { ...event, stroke: { ...stroke, points: [[0, 999]] } })
  const drawn = once(host, 'ink')
  artist.emit('ink', event)
  assert.deepEqual((await drawn)[0], event)
  const moved = once(host, 'ink')
  artist.emit('ink', { op: 'add', points: [[11, 12]] })
  await moved
  const replacement = device()
  const snapshot = once(replacement, 'canvas')
  await replacement.send('resume', b.credentials)
  assert.deepEqual((await snapshot)[0], [{ ...stroke, points: [[10, 15], [11, 12]] }])
  assert.equal(replacement.view.word, undefined)
  const undone = once(host, 'ink')
  artist.emit('ink', { op: 'undo' })
  await undone
  const cleared = once(host, 'canvas')
  host.emit('sync')
  assert.deepEqual((await cleared)[0], [])
  assert.equal((await a.answer('wrong guess!')).correct, false)
  assert.equal((await a.answer(word.toUpperCase() + '!')).correct, true)
  await replacement.wait(r => r.guesses?.length === 2)
  assert.equal(replacement.view.word, undefined)
  assert.deepEqual(replacement.view.guesses[1], { id: a.view.me, text: '', correct: true })
  await replacement.answer(word)
  await host.wait(r => r.phase === 'reveal')
  assert.equal(host.view.word, word)
  assert.equal(host.view.players.find(p => p.id === artist.view.me).gain, 1000)
  const drawers = new Set([artist.view.me])
  for (const round of [2, 3]) {
    await host.send('next')
    await host.wait(r => r.round === round)
    drawers.add(host.view.drawer)
    assert.deepEqual(host.view.guesses, [])
    await host.send('reveal')
  }
  assert.equal(drawers.size, 3)
  await host.send('next')
  await host.wait(r => r.phase === 'final')
})

test('a full party can join at once, reconnect, and finish a round together', async t => {
  const { host, code, join, device } = await setup(t, 'quiz')
  const players = await Promise.all(Array.from({ length: 12 }, (_, i) => join('Guest ' + i)))
  const extra = device()
  assert.equal((await extra.act('join', { code, name: 'Overflow', avatar: 0 })).ok, false)
  await host.send('start')
  await Promise.all(players.map(p => p.wait(r => r.phase === 'play')))
  const first = players.pop()
  await first.answer(0)
  first.disconnect()
  await extra.send('resume', first.credentials)
  await extra.wait(r => r.me === first.view.me && r.answer === 0)
  await Promise.all(players.map(p => p.answer(1)))
  await host.wait(r => r.phase === 'reveal')
  assert.equal(Object.keys(host.view.answers).length, 12)
})

test('players who explicitly leave do not create empty drawing turns', async t => {
  const { host, join } = await setup(t, 'draw')
  const phones = await Promise.all(['Ari', 'Bo', 'Cam'].map(join))
  await host.send('start')
  await host.wait(r => r.phase === 'play')
  const drawer = phones.find(p => p.view.me === host.view.drawer)
  const other = phones.find(p => p !== drawer)
  await other.send('leave')
  await host.wait(r => r.total === 2)
  await drawer.send('leave')
  await host.wait(r => r.phase === 'reveal' && r.total === 1)
  await host.send('next')
  await host.wait(r => r.phase === 'final')
  await host.send('lobby')
  await host.wait(r => r.phase === 'lobby' && r.players.length === 1)
})

test('server deadline reveals without host input, then abandoned hosts expire', { timeout: 3000 }, async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: Date.now() })
  const { host, join, code, token, device, io } = await setup(t, 'quiz')
  const player = await join('Ari')
  await host.send('start')
  await host.wait(r => r.phase === 'play')
  assert.equal(host.view.endAt - host.view.serverNow, 20_000)
  t.mock.timers.tick(20_000)
  await player.wait(r => r.phase === 'reveal')
  assert.equal(player.view.players[0].score, 0)
  assert.equal((await player.act('answer', { round: 1, value: player.view.correct })).ok, false)
  const disconnected = once(io.sockets.sockets.get(host.id), 'disconnect')
  host.disconnect()
  await disconnected
  const ended = once(player, 'closed')
  t.mock.timers.tick(10 * 60_000)
  assert.match((await ended)[0], /expired/)
  assert.equal((await device().act('resume', { code, token })).ok, false)
})
