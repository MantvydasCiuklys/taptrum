import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advanceClock, createRoom, joinPlayer, playAction, roomState, stopClock } from '../server/rooms.mjs'
import { friendGames, twoOptions } from '../shared/custom.mjs'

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

test('guests add cards in the lobby, which turn up once each without a name', t => {
  const room = createRoom('likely')
  t.after(() => stopClock(room))
  const [ari, bo] = ['Ari', 'Bo', 'Cam'].map((name, avatar) => Object.assign(joinPlayer(room, { type: 'join', name, avatar }), { connected: true }))
  const add = (player, text) => playAction(room, player, { type: 'addCard', text })
  add(ari, 'Who’s most likely to miss the last bus?')
  add(ari, 'Who’s most likely to adopt a goat?')
  add(bo, 'Who’s most likely to win a raffle?')
  assert.throws(() => add(bo, 'who’s most likely to adopt a goat?'), /already added/)
  assert.throws(() => add(bo, '  '), /card/i)
  assert.deepEqual(roomState(room, ari).friendCards.mine.length, 2)
  assert.deepEqual(roomState(room, room.host).friendCards, { count: 3, mine: [] })
  assert.throws(() => playAction(room, bo, { type: 'dropCards' }), /Only the host/)
  playAction(room, ari, { type: 'dropCards', text: 'Who’s most likely to adopt a goat?' })

  playAction(room, room.host, { type: 'start' })
  const seen = []
  while (room.phase !== 'final') {
    const view = roomState(room, room.host)
    if (room.phase === 'play' && view.fromFriend) seen.push(view.prompt)
    playAction(room, room.host, { type: room.phase === 'play' ? 'reveal' : 'next', round: room.round, position: view.position })
  }
  assert.deepEqual(seen.sort(), ['Who’s most likely to miss the last bus?', 'Who’s most likely to win a raffle?'])
  playAction(room, room.host, { type: 'lobby' })
  assert.equal(roomState(room, ari).friendCards.count, 0)
})

test('a full stack of guest cards all get played, and a removed guest takes theirs along', t => {
  for (const game of friendGames) {
    const room = createRoom(game)
    t.after(() => stopClock(room))
    const players = ['Ari', 'Bo', 'Cam', 'Dee'].map((name, avatar) => Object.assign(joinPlayer(room, { type: 'join', name, avatar }), { connected: true }))
    players.forEach((player, i) => playAction(room, player, { type: 'addCard', text: game === 'dilemma' ? 'Fly ' + i + ' | Swim' : 'Card ' + i }))
    playAction(room, room.host, { type: 'kick', id: players[3].id })
    assert.equal(roomState(room, room.host).friendCards.count, 3)
    playAction(room, room.host, { type: 'configure', rounds: 3 })
    playAction(room, room.host, { type: 'start' })
    for (let round = 1; round <= 3; round++) {
      assert.ok(roomState(room, players[0]).fromFriend, game + ' round ' + round)
      const go = type => playAction(room, room.host, { type, round: room.round, position: roomState(room, room.host).position })
      while (room.phase === 'play') advanceClock(room, room.endAt)
      if (round < 3) go('next')
    }
  }
})

test('a half-written Most Likely card becomes a whole question, and a Custom only pack sets it aside', t => {
  const room = createRoom('likely')
  t.after(() => stopClock(room))
  const ari = Object.assign(joinPlayer(room, { type: 'join', name: 'Ari', avatar: 0 }), { connected: true })
  playAction(room, ari, { type: 'addCard', text: 'To burn toast?' })
  assert.deepEqual(roomState(room, ari).friendCards.mine, ['Who’s most likely to burn toast?'])
  playAction(room, room.host, { type: 'configure', custom: { mode: 'only', cards: ['Kas labiausiai vėluoja?'] } })
  assert.equal(roomState(room, ari).friendCards.held, true)
  playAction(room, room.host, { type: 'configure', custom: { mode: 'off' } })
  assert.equal(roomState(room, ari).friendCards.held, undefined)
})
