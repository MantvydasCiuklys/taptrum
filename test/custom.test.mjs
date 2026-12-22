import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRoom, joinPlayer, playAction, roomState, stopClock } from '../server/rooms.mjs'
import { twoOptions } from '../shared/custom.mjs'

function started(t, game, cards) {
  const room = createRoom(game)
  t.after(() => stopClock(room))
  for (const [avatar, name] of ['Ari', 'Bo', 'Cam'].entries()) joinPlayer(room, { type: 'join', name, avatar }).connected = true
  playAction(room, room.host, { type: 'configure', custom: { mode: 'only', cards } })
  playAction(room, room.host, { type: 'start' })
  return roomState(room, room.players[0])
}

test('people can bring their own yes-or-no questions, choices and photo prompts', t => {
  const question = started(t, 'readroom', ['Have you ever missed a flight?'])
  assert.equal(question.prompt, 'Have you ever missed a flight?')
  assert.equal(question.stage, 'raise')
  assert.deepEqual(started(t, 'dilemma', ['Fly | Be invisible']).choices, ['Fly', 'Be invisible'])
  const photo = started(t, 'photo', ['Proof that you were really there'])
  assert.equal(photo.prompt, 'Proof that you were really there')
  assert.throws(() => started(t, 'dilemma', ['Fly']), /Card 1 needs two different options/)
  assert.throws(() => started(t, 'dilemma', ['Fly | fly']), /two different options/)
})

test('a choice can be written the way people say it', () => {
  assert.deepEqual(twoOptions('Would you rather fly or be invisible?'), ['Fly', 'Be invisible'])
  assert.deepEqual(twoOptions('Tea or coffee | Hot chocolate'), ['Tea or coffee', 'Hot chocolate'])
  for (const text of ['Tea', 'Tea |', 'a | b | c', 'Tea or coffee or juice']) assert.equal(twoOptions(text), undefined)
})
