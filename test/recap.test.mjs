import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRoom, joinPlayer, leavePlayer, playAction, roomState } from '../server/rooms.mjs'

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
