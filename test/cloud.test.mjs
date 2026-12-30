import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import worker from '../server/cloud.mjs'
import { take } from '../server/deal.mjs'

// Keep the D1 call boundary asynchronous: simultaneous requests should read
// the same initial revision and contend when writing it back.
function setup(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(`CREATE TABLE rooms (code TEXT PRIMARY KEY, revision TEXT NOT NULL, version INTEGER NOT NULL,
    canvas_version INTEGER NOT NULL, expires_at INTEGER NOT NULL, snapshot TEXT NOT NULL);
    CREATE INDEX rooms_expiry ON rooms(expires_at);`)
  const DB = {
    prepare(sql) {
      const stmt = db.prepare(sql)
      return {
        bind(...args) {
          return {
            async first() { return stmt.get(...args) ?? null },
            async run() { return { meta: stmt.run(...args) } },
          }
        },
      }
    },
  }
  async function send(input) {
    const request = new Request('https://example.test/api/room', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
    })
    const result = await worker.fetch(request, { DB })
    assert.equal(result.status, 200)
    assert.equal(result.headers.get('Cache-Control'), 'no-store')
    return result.json()
  }
  async function open(game) {
    const host = await send({ action: { type: 'create', game } })
    assert.equal(host.ack.ok, true)
    assert.equal(host.state.me, 'host')
    return host.ack
  }
  async function join({ code }, name) {
    const player = await send({ action: { type: 'join', code, name, avatar: 1 } })
    assert.equal(player.ack.ok, true, player.ack.error)
    return player.ack
  }
  const act = (credentials, type, data) => send({ credentials, action: { type, ...data } })
  return { send, open, join, db, act }
}

test('D1 concurrent joins and answers preserve all players, scores, and privacy', async t => {
  const { open, send, join, act } = setup(t)
  const host = await open('quiz')
  const players = await Promise.all(Array.from({ length: 12 }, (_, i) => join(host, 'Phone ' + i)))
  const initial = await act(host, 'start')
  assert.equal(initial.state.players.length, 12)
  const [card] = take({ game: 'quiz' }, 1, q => q.question === initial.state.prompt)
  const value = initial.state.choices.indexOf(card.choices[card.correct])
  assert.notEqual(value, -1)
  const action = { type: 'answer', round: 1, value }
  const requestId = crypto.randomUUID()
  const pending = await send({ credentials: players[0], action, requestId })
  const retry = await send({ credentials: players[0], action, requestId })
  assert.equal(retry.version, pending.version)
  assert.equal(retry.ack.ok, true)
  assert.equal(retry.state.answer, value)
  const other = await send({ credentials: players[1] })
  assert.equal(other.state.answer, undefined)
  assert.equal(other.state.answers, undefined)
  assert.equal(other.state.correct, undefined)
  assert.equal(other.state.players.find(p => p.answered).gain, 0)
  assert.equal(JSON.stringify(other).includes(players[0].token), false)
  const results = await Promise.all(players.slice(1).map(credentials => send({ credentials, action })))
  assert.ok(results.every(r => r.ack.ok))
  const final = await send({ credentials: host })
  assert.equal(final.state.phase, 'reveal')
  assert.ok(final.state.players.every(p => p.gain >= 500 && p.gain === p.score))
  assert.equal(Object.keys(final.state.answers).length, 12)
})

test('D1 recovers canvases, deduplicates strokes, protects words, and clears on the next turn', async t => {
  const { open, send, join, act } = setup(t)
  const host = await open('draw')
  const phones = [await join(host, 'Ari'), await join(host, 'Bo')]
  await act(host, 'start')
  const views = await Promise.all(phones.map(credentials => send({ credentials })))
  const i = views.findIndex(r => r.state.word)
  const artist = phones[i], guesser = phones[1 - i]
  const { version, canvasVersion, state } = views[i]
  assert.deepEqual(views[i].canvas, [])
  assert.equal(views[1 - i].state.word, undefined)
  const stroke = { color: '#000000', size: 2, points: [[0, 0]] }
  const ink = [{ op: 'start', stroke }, { op: 'add', points: [[4, 5]] }]
  const input = { ink, canvasVersion, version, round: 1, requestId: crypto.randomUUID() }
  assert.equal((await send({ ...input, credentials: guesser })).canvasVersion, canvasVersion)
  const paint = await send({ ...input, credentials: artist })
  assert.equal(paint.canvasVersion, canvasVersion + 1)
  assert.equal(paint.canvas, undefined)
  assert.equal(paint.state, undefined)
  const retry = await send({ ...input, credentials: artist })
  assert.equal(retry.canvasVersion, paint.canvasVersion)
  const live = await send({ credentials: host, canvasVersion, version })
  assert.equal(live.state, undefined)
  assert.deepEqual(live.canvas, [{ ...stroke, points: [[0, 0], [4, 5]] }])
  const resumed = await send({ action: { type: 'resume', ...artist } })
  assert.deepEqual(resumed.ack, artist)
  assert.equal(resumed.state.word, state.word)
  assert.deepEqual(resumed.canvas, live.canvas)
  const guessed = await act(guesser, 'answer', { value: state.word, round: 1 })
  assert.equal(guessed.ack.correct, true)
  assert.equal(guessed.state.phase, 'reveal')
  assert.equal(guessed.state.players.find(p => p.id === state.me).score, 500)
  const next = await act(host, 'next')
  assert.deepEqual(next.canvas, [])
  assert.notEqual(next.state.drawer, state.me)
  const late = await send({ ...input, credentials: guesser })
  assert.deepEqual(late.canvas, [])
})

test('D1 checks deadlines on reads, throttles heartbeats and expires abandoned seats and rooms', async t => {
  const { open, send, join, db, act } = setup(t)
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const host = await open('quiz')
  const player = await join(host, 'Ari')
  const { version } = await act(host, 'start')
  const revision = () => db.prepare('SELECT revision FROM rooms').get().revision
  const original = revision()
  now += 9000
  const poll = await send({ credentials: host, version })
  assert.equal(poll.state, undefined)
  assert.equal(revision(), original)
  now += 2000
  assert.equal((await send({ credentials: host, version })).version, version)
  assert.notEqual(revision(), original)
  now += 9000
  const late = await act(player, 'answer', { round: 1, value: 0 })
  assert.equal(late.ack.ok, false)
  assert.equal(late.state.phase, 'reveal')
  assert.equal(late.state.players[0].score, 0)
  await act(host, 'lobby')
  now += 25_000
  assert.equal((await send({ credentials: host })).state.players[0].connected, false)
  assert.equal((await send({ credentials: player })).state.players[0].connected, true)
  now += 91_000
  assert.deepEqual((await send({ credentials: host })).state.players, [])
  assert.ok((await send({ credentials: player })).closed)
  now += 600_000
  assert.ok((await send({ credentials: host })).closed)
  await open('draw')
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM rooms').get().n, 1)
})

test('D1 host controls, room switching, voting ties, leaving, kicking, and ending', async t => {
  const { open, send, join, act } = setup(t)
  const host = await open('quiz')
  const ari = await join(host, 'Ari')
  const bo = await join(host, 'Bo')
  const cam = await join(host, 'Cam')
  assert.ok((await send({ credentials: { ...host, token: '' } })).closed)
  assert.equal((await act(ari, 'end')).ack.ok, false)
  assert.equal((await act(ari, 'start')).ack.ok, false)
  assert.equal((await act(host, 'game', { game: 'likely' })).state.game, 'likely')
  const { state } = await act(host, 'start')
  const answer = (p, i) => act(p, 'answer', { round: 1, value: state.players[i].id })
  await answer(ari, 0)
  await answer(bo, 1)
  const result = await answer(cam, 2)
  assert.deepEqual(result.state.players.map(p => p.score), [500, 500, 500])
  await act(host, 'lobby')
  await act(host, 'kick', { id: state.players[0].id })
  assert.ok((await send({ credentials: ari })).closed)
  assert.ok((await act(bo, 'leave')).closed)
  assert.ok((await act(cam, 'leave')).closed)
  assert.deepEqual((await send({ credentials: host })).state.players, [])
  assert.ok((await act(host, 'end')).closed)
  assert.ok((await send({ credentials: host })).closed)
})
