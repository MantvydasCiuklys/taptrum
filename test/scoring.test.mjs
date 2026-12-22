import assert from 'node:assert/strict'
import { test } from 'node:test'
import { games } from '../shared/games.mjs'
import { estimatePoints } from '../shared/estimate.mjs'
import { raceLeg, wakeRide } from '../shared/wake.mjs'
import { advanceClock, createRoom, joinPlayer, leavePlayer, playAction, roomState } from '../server/rooms.mjs'

function lobby(game, size) {
  const room = createRoom(game)
  Object.assign(room.host, { connected: true, seenAt: Date.now() })
  for (let i = 0; i < size; i++) addPlayer(room, i)
  return room
}

function addPlayer(room, i) {
  return Object.assign(joinPlayer(room, { type: 'join', name: 'P' + i, avatar: i }), { connected: true, seenAt: Date.now() })
}

const send = (room, seat, action) => playAction(room, seat, { round: room.round, position: roomState(room, seat).position, ...action })
const scores = room => Object.fromEntries(room.players.map(p => [p.id, p.score]))

test('the rules come before the first clock, once for each group and game', () => {
  const room = lobby('quiz', 2)
  send(room, room.host, { type: 'start', intro: true })
  assert.equal(room.phase, 'intro')
  const view = roomState(room, room.players[0])
  assert.equal(view.phase, 'intro')
  assert.equal(view.endAt, 0)
  assert.equal(view.prompt, '', 'No question is dealt before the group is ready')
  assert.equal(advanceClock(room, Date.now() + 3_600_000), false, 'The rules never time out')
  assert.throws(() => send(room, room.players[0], { type: 'begin' }), /Only the host/)
  send(room, room.host, { type: 'begin' })
  assert.equal(room.phase, 'play')
  assert.equal(room.round, 1)
  assert.ok(room.endAt - Date.now() > (games.quiz.seconds - 1) * 1000, 'Round 1 gets its full time')

  send(room, room.host, { type: 'lobby' })
  send(room, room.host, { type: 'start', intro: true })
  assert.equal(room.phase, 'play', 'Everyone already knows this game')
  send(room, room.host, { type: 'lobby' })
  addPlayer(room, 5)
  send(room, room.host, { type: 'start', intro: true })
  assert.equal(room.phase, 'intro', 'A new player has not seen the rules')
  send(room, room.host, { type: 'lobby' })
})

test('every game shows its rules without revealing a deal', () => {
  for (const game of Object.keys(games)) {
    const room = lobby(game, Math.max(3, games[game].min))
    if (game === 'photo') room.host.socket = null
    send(room, room.host, { type: 'start', intro: true })
    const waits = games[game].seconds > 0 && game !== 'flip'
    assert.equal(room.phase, waits ? 'intro' : 'play', game)
    if (waits) {
      assert.equal(room.card, undefined, game)
      for (const seat of [room.host, ...room.players]) roomState(room, seat)
      send(room, room.host, { type: 'begin' })
      assert.equal(room.phase, 'play', game)
    }
    send(room, room.host, { type: 'lobby' })
  }
})

test('a game cannot begin if too many players leave while reading the rules', () => {
  const room = lobby('mime', 2)
  send(room, room.host, { type: 'start', intro: true })
  leavePlayer(room, room.players[0])
  assert.throws(() => send(room, room.host, { type: 'begin' }), /Too many players have left/)
  send(room, room.host, { type: 'lobby' })
  assert.equal(room.phase, 'lobby')
})

test('Act It Out and Off Limits reward the performer and the named guesser', () => {
  for (const game of ['mime', 'describe']) {
    const room = lobby(game, 3)
    send(room, room.host, { type: 'start' })
    const actor = room.players.find(p => p.id === room.performance.performer)
    const [friend, other] = room.players.filter(p => p !== actor)
    const mark = action => send(room, actor, { type: 'perform', turnIndex: room.performance.marks.length + 1, ...action })
    assert.throws(() => mark({ solved: true }), /who guessed/)
    assert.throws(() => mark({ solved: true, guesser: actor.id }), /who guessed/)
    mark({ solved: true, guesser: friend.id })
    mark({ solved: false })
    assert.ok(roomState(room, other).players.every(p => p.gain === 0), 'Points stay hidden until the turn ends')
    send(room, room.host, { type: 'reveal' })
    assert.deepEqual(scores(room), { [actor.id]: 250, [friend.id]: 250, [other.id]: 0 })
    send(room, room.host, { type: 'lobby' })
  }
})

test('the Flip It guesser can thank one clue giver', () => {
  const room = lobby('flip', 3)
  send(room, room.host, { type: 'start' })
  const guesser = room.players.find(p => p.id === room.performance.performer)
  const [ari, bo] = room.players.filter(p => p !== guesser)
  const thank = (seat, id) => send(room, seat, { type: 'flipBest', id })
  assert.throws(() => thank(guesser, ari.id), /closed/)
  send(room, room.host, { type: 'reveal' })
  assert.throws(() => thank(ari, ari.id), /Only the guesser/)
  assert.throws(() => thank(guesser, guesser.id), /Choose a friend/)
  thank(guesser, ari.id)
  assert.equal(ari.score, 2)
  thank(guesser, bo.id)
  assert.deepEqual([ari.score, bo.score, roomState(room, bo).flip.best], [0, 2, bo.id])
  thank(guesser, bo.id)
  assert.deepEqual([bo.score, roomState(room, bo).flip.best], [0, undefined])
  send(room, room.host, { type: 'lobby' })
})

test('a wake carries every boat the same distance', () => {
  const boats = ['a', 'b', 'c', 'd'].map(id => ({ id, position: 0 }))
  const moves = raceLeg(boats, { a: 1, b: 2, c: 7 })
  assert.deepEqual(moves.map(m => m.to), [wakeRide, 2, 7, 0])
  assert.equal(moves[0].speed + moves[0].boost, wakeRide)
})

test('near misses score in Close Enough', () => {
  assert.equal(estimatePoints(40, 40, 100), 1000, 'The closest guess always wins')
  assert.equal(estimatePoints(10, 5, 100), 500)
  assert.equal(estimatePoints(25, 5, 100), 250)
  assert.equal(estimatePoints(26, 5, 100), 0)
})

test('majority games need three players', () => {
  for (const game of ['likely', 'dilemma']) {
    const room = lobby(game, 2)
    assert.throws(() => send(room, room.host, { type: 'start' }), /at least 3 players/)
  }
})
