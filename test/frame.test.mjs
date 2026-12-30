import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decks } from '../server/deal.mjs'
import {
  advanceClock, createRoom, InvalidAction, joinPlayer, leavePlayer, playAction, revealIfComplete, roomState,
} from '../server/rooms.mjs'

const strokes = [{ color: '#17191e', size: 6, points: [[10, 10], [200, 200]] }]

function start(size) {
  const room = createRoom('frame')
  Object.assign(room.host, { connected: true, seenAt: Date.now() })
  for (let i = 0; i < size; i++) {
    Object.assign(joinPlayer(room, { type: 'join', name: 'P' + i, avatar: i }), { connected: true, seenAt: Date.now() })
  }
  send(room, room.host, { type: 'start' })
  return room
}

const send = (room, seat, action) => playAction(room, seat, {
  round: room.round, stage: room.card?.stage, position: roomState(room, seat).position, ...action,
})
const draw = (room, player) => send(room, player, { type: 'sketch', strokes })
const title = (room, player, value) => send(room, player, { type: 'answer', value })
const view = (room, seat) => JSON.parse(JSON.stringify(roomState(room, seat)))

function writeAll(room, skip = []) {
  for (const [i, player] of room.players.entries()) {
    if (skip.includes(player)) continue
    for (let n = 0; room.card.stage === 'write' && player.answer === undefined; n++) title(room, player, `Fake ${i} ${n}`)
  }
}

test('everyone draws, titles others’ work, then votes on one picture at a time', () => {
  for (const [size, fakes] of [[3, 2], [4, 3], [12, 3]]) {
    const room = start(size)
    assert.equal(room.card.stage, 'sketch')
    assert.equal(view(room, room.host).total, size)
    assert.equal(new Set(room.players.map(p => view(room, p).prompt)).size, size, 'Everyone draws something different')
    assert.equal(view(room, room.host).prompt, '')
    room.players.forEach(p => draw(room, p))
    assert.equal(room.card.stage, 'write')
    for (const player of room.players) {
      const { frame } = view(room, player)
      assert.equal(frame.count, fakes)
      assert.equal(frame.strokes.length, 1)
    }
    writeAll(room)
    assert.equal(room.card.stage, 'vote')
    assert.equal(room.round, 1)
    assert.equal(room.card.entries.length, 4, 'Four titles at every size')
    const authors = room.card.entries.map(entry => entry.author).filter(Boolean)
    assert.equal(authors.length, fakes)
    assert.ok(!authors.includes(room.card.artist), 'Nobody titles their own drawing')
  }
})

test('voting pays the spotter, the artist and the bluffer, and the artist sits out', () => {
  const room = start(4)
  room.players.forEach(p => draw(room, p))
  writeAll(room)
  const { artist, correct, entries } = room.card
  const painter = room.players.find(p => p.id === artist)
  assert.throws(() => send(room, painter, { type: 'answer', value: correct }), InvalidAction)
  const voters = room.players.filter(p => p !== painter)
  const own = entries.findIndex(entry => entry.author === voters[0].id)
  assert.throws(() => send(room, voters[0], { type: 'answer', value: own }), InvalidAction)
  const bluff = entries.findIndex(entry => entry.author === voters[1].id)
  send(room, voters[0], { type: 'answer', value: bluff })
  send(room, voters[1], { type: 'answer', value: correct })
  send(room, voters[2], { type: 'answer', value: correct })
  assert.equal(room.phase, 'reveal')
  assert.deepEqual([painter, ...voters].map(p => p.gain), [500, 0, 750, 500])
  const shown = view(room, room.host)
  assert.equal(shown.correct, correct)
  assert.equal(shown.frame.artist, artist)
})

test('no screen can tell which title is real before the reveal', () => {
  const room = start(5)
  const titles = room.players.map(p => view(room, p).prompt)
  room.players.forEach(p => draw(room, p))
  for (const seat of [room.host, ...room.players]) {
    const text = JSON.stringify(roomState(room, seat))
    assert.ok(titles.every(value => !text.includes(value)), 'Titles stay secret while others invent theirs')
  }
  writeAll(room)
  for (const seat of [room.host, ...room.players]) {
    const state = view(room, seat)
    for (const field of ['correct', 'authors', 'answers']) assert.ok(!(field in state), field)
  }
})

test('a title that is already taken is refused without saying why', () => {
  const room = start(4)
  room.players.forEach(p => draw(room, p))
  const [player] = room.players
  const [artist] = room.frame.jobs[player.id]
  const real = room.frame.cards[artist].title
  assert.throws(() => title(room, player, real.toUpperCase()), { message: 'That title is taken. Try a different idea.' })
  assert.throws(() => title(room, player, '  '), InvalidAction)
  assert.throws(() => title(room, player, 7), InvalidAction)
  title(room, player, 'Something else')
  assert.equal(view(room, player).frame.step, 2)
})

test('missing drawings are skipped and missing titles get a stand-in', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_800_000_000_000 })
  const room = start(4)
  draw(room, room.players[0])
  draw(room, room.players[1])
  t.mock.timers.tick(76_000)
  advanceClock(room, Date.now())
  assert.equal(room.card.stage, 'write')
  assert.equal(view(room, room.host).total, 2)
  t.mock.timers.tick(76_000)
  advanceClock(room, Date.now())
  assert.equal(room.card.stage, 'vote')
  assert.equal(room.card.entries.length, 2, 'The real title and the house’s')
  assert.ok(room.card.entries.every(entry => entry.author === ''))
})

test('a game with no drawings at all still ends', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_800_000_000_000 })
  const room = start(3)
  t.mock.timers.tick(76_000)
  advanceClock(room, Date.now())
  assert.equal(room.phase, 'reveal')
  assert.equal(view(room, room.host).total, 1)
  send(room, room.host, { type: 'next' })
  assert.equal(room.phase, 'final')
})

test('only valid sketches are accepted, once each', () => {
  const room = start(3)
  const [player] = room.players
  for (const bad of [undefined, [], [{}], [{ color: 'red', size: 6, points: [[1, 1]] }], [{ ...strokes[0], points: [[900, 1]] }]]) {
    assert.throws(() => send(room, player, { type: 'sketch', strokes: bad }), InvalidAction)
  }
  assert.throws(() => send(room, room.host, { type: 'sketch', strokes }), InvalidAction)
  draw(room, player)
  assert.throws(() => draw(room, player), InvalidAction)
})

test('every drawing prompt has a different, believable stand-in title', () => {
  const titles = decks.frame.flatMap(card => [card.title, card.decoy])
  assert.ok(decks.frame.length >= 120)
  assert.equal(new Set(titles.map(text => text.toLowerCase())).size, titles.length)
  assert.ok(titles.every(text => text.length <= 60 && !text.includes('\u2014')))
})

test('a title sent twice never lands on a second drawing', () => {
  const room = start(4)
  room.players.forEach(p => draw(room, p))
  const [player, other] = room.players
  title(room, player, 'Lost in the post')
  // The reply was lost, so the phone sends the same words again.
  assert.throws(() => title(room, player, 'lost in the post!'), InvalidAction)
  assert.equal(view(room, player).frame.step, 2)
  title(room, player, 'A second idea')
  assert.doesNotThrow(() => title(room, other, 'Something of my own'))
})

test('deck history can’t reveal later titles to the host between drawings', () => {
  const room = start(4)
  room.players.forEach(p => draw(room, p))
  writeAll(room)
  const vote = () => room.players.filter(p => p.id !== room.card.artist)
    .forEach(p => send(room, p, { type: 'answer', value: room.card.correct }))
  while (room.phase !== 'final') {
    vote()
    assert.equal(room.phase, 'reveal')
    assert.ok(!('history' in view(room, room.host)), 'Titles still to come were dealt at the start')
    send(room, room.host, { type: 'next' })
  }
  assert.ok('frame' in view(room, room.host).history, 'The deck still remembers what was played')
})

test('a phone that reloads after voting still sees the drawing', () => {
  const room = start(3)
  room.players.forEach(p => draw(room, p))
  writeAll(room)
  const voter = room.players.find(p => p.id !== room.card.artist)
  send(room, voter, { type: 'answer', value: room.card.correct })
  assert.equal(room.phase, 'play')
  assert.equal(view(room, voter).frame.strokes.length, 1)
})

test('drawings by people who left are shared evenly', () => {
  for (let run = 0; run < 20; run++) {
    const room = start(12)
    room.players.forEach((p, i) => i < 11 && draw(room, p))
    room.players.slice(0, 5).forEach(p => leavePlayer(room, p))
    draw(room, room.players[11])
    revealIfComplete(room)
    assert.equal(room.card.stage, 'write')
    const counts = room.players.slice(5).map(p => room.frame.jobs[p.id].length)
    assert.equal(counts.reduce((a, b) => a + b), 36)
    assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, counts.join())
    for (const [id, jobs] of Object.entries(room.frame.jobs)) {
      assert.ok(!jobs.includes(id) && new Set(jobs).size === jobs.length)
    }
  }
})
