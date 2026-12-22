import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cheer, createRoom, joinPlayer, leavePlayer, playAction, roomState } from '../server/rooms.mjs'

function lobby(game, size) {
  const room = createRoom(game)
  Object.assign(room.host, { connected: true, seenAt: Date.now() })
  for (let i = 0; i < size; i++) {
    Object.assign(joinPlayer(room, { type: 'join', name: 'P' + i, avatar: i }), { connected: true, seenAt: Date.now() })
  }
  return room
}
const send = (room, seat, action) => playAction(room, seat, { round: room.round, position: roomState(room, seat).position, ...action })
const night = room => roomState(room, room.host).night

// Everyone writes a line, then votes for the first player's.
function punchline(room, favorite) {
  for (const p of room.players) send(room, p, { type: 'answer', stage: 'write', value: 'Line by ' + p.name })
  const pick = room.card.entries.findIndex(entry => entry.author === favorite.id)
  const second = room.card.entries.findIndex(entry => entry.author !== favorite.id)
  for (const p of room.players) send(room, p, { type: 'answer', stage: 'vote', value: p === favorite ? second : pick })
}

test('the funniest player and line are remembered until they leave', () => {
  const room = lobby('punchline', 4)
  const [star, ...others] = room.players
  send(room, room.host, { type: 'configure', rounds: 3 })
  send(room, room.host, { type: 'start' })
  for (let round = 0; round < 3; round++) {
    punchline(room, star)
    send(room, room.host, { type: 'next' })
  }
  assert.equal(room.phase, 'final')
  assert.deepEqual(night(room).awards, [{ kind: 'comedian', ids: [star.id], count: 9 }])
  assert.equal(night(room).lines.length, 3)
  assert.deepEqual([night(room).lines[0].text, night(room).lines[0].by, night(room).lines[0].votes], ['Line by P0', star.id, 3])

  send(room, room.host, { type: 'lobby' })
  assert.equal(night(room).awards.length, 1, 'Awards last all night')
  leavePlayer(room, star)
  assert.equal(night(room).lines, undefined, 'Lines leave with their author')
  assert.ok(others.every(p => !night(room).awards?.some(award => award.kind === 'comedian' && award.count > 3 && award.ids.includes(p.id))))
})

test('one good round is not an award', () => {
  const room = lobby('quiz', 2)
  send(room, room.host, { type: 'start' })
  send(room, room.players[0], { type: 'answer', value: room.card.correct })
  send(room, room.host, { type: 'reveal' })
  send(room, room.host, { type: 'next' })
  send(room, room.host, { type: 'reveal' })
  send(room, room.host, { type: 'lobby' })
  assert.equal(night(room).awards, undefined)
})

test('the biggest fan reacts all night, not once or twice', () => {
  const room = lobby('quiz', 3)
  const [fan] = room.players
  // Each game adds these reactions, then goes back to the lobby.
  const game = times => {
    send(room, room.host, { type: 'start' })
    assert.ok(!cheer(room, fan, 'fire'), 'Not during a question')
    send(room, room.host, { type: 'reveal' })
    for (let i = 0; i < times; i++) {
      fan.cheeredAt = 0
      assert.ok(cheer(room, fan, 'fire'))
    }
    send(room, room.host, { type: 'lobby' })
  }
  game(9)
  assert.equal(night(room).awards, undefined)
  game(3)
  assert.deepEqual(night(room).awards, [{ kind: 'fan', ids: [fan.id], count: 12 }])
})

test('the host picks the next game from the results without using the queue', () => {
  const room = lobby('quiz', 3)
  playAction(room, room.host, { type: 'queue', games: ['mime'] })
  playAction(room, room.host, { type: 'start' })
  assert.throws(() => playAction(room, room.host, { type: 'nextGame', game: 'sync' }), /between games/)
  while (room.phase !== 'final') playAction(room, room.host, { type: room.phase === 'play' ? 'reveal' : 'next' })
  assert.throws(() => playAction(room, room.players[0], { type: 'nextGame', game: 'sync' }))
  assert.throws(() => playAction(room, room.host, { type: 'nextGame', game: 'constructor' }), /available game/)
  playAction(room, room.host, { type: 'nextGame', game: 'sync' })
  assert.equal(room.phase, 'lobby')
  assert.equal(room.game, 'sync')
  assert.deepEqual(room.queue, ['mime'])
  playAction(room, room.host, { type: 'nextGame' })
  assert.equal(room.game, 'mime')
})

test('playing alone counts as a game, not a win', () => {
  const room = lobby('recall', 1)
  send(room, room.host, { type: 'start' })
  while (room.phase !== 'final') {
    if (room.phase === 'play') {
      room.players[0].score += 100
      send(room, room.host, { type: 'reveal' })
    } else send(room, room.host, { type: 'next' })
  }
  assert.equal(night(room).played, 1)
  assert.deepEqual(night(room).wins, {})
})
