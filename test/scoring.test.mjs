import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decks } from '../server/deal.mjs'
import { namesPoster } from '../server/bill.mjs'
import { filmTitles } from '../server/double-bill.mjs'
import { secondsFor } from '../shared/timing.mjs'
import { countsDouble, games } from '../shared/games.mjs'
import { linkClue } from '../shared/links.mjs'
import { estimatePoints, timingPoints } from '../shared/estimate.mjs'
import { raceLeg, wakeRide } from '../shared/wake.mjs'
import { callbackActions } from '../server/decks/callback.mjs'
import { advanceClock, createRoom, joinPlayer, leavePlayer, playAction, roomState, stopClock, waitForAnswer } from '../server/rooms.mjs'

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

test('the round begins once every phone has read the rules', () => {
  const room = lobby('quiz', 3)
  send(room, room.host, { type: 'start', intro: true })
  const [first, second, third] = room.players
  send(room, first, { type: 'gotIt' })
  send(room, first, { type: 'gotIt' })
  assert.deepEqual(roomState(room, room.host).players.map(p => p.answered), [true, false, false])
  assert.equal(room.phase, 'intro')
  third.connected = false
  send(room, second, { type: 'gotIt' })
  assert.equal(room.phase, 'play', 'A phone that dropped out does not hold up the group')
  assert.equal(room.round, 1)
  send(room, first, { type: 'gotIt' })
  assert.equal(room.round, 1, 'A late tap changes nothing')
})

test('someone who leaves while reading the rules does not hold up the rest', () => {
  for (const leave of [(room, p) => leavePlayer(room, p), (room, p) => send(room, room.host, { type: 'kick', id: p.id })]) {
    const room = lobby('quiz', 3)
    send(room, room.host, { type: 'start', intro: true })
    const [first, second, third] = room.players
    leave(room, first)
    assert.equal(room.phase, 'intro', 'Nobody has read them yet')
    send(room, second, { type: 'gotIt' })
    assert.equal(room.phase, 'intro')
    leave(room, third)
    assert.equal(room.phase, 'play')
  }
})

test('a phone that locks while its owner reads the rules gets a moment to return', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_800_000_000_000 })
  const room = lobby('quiz', 3)
  room.host.socket = null
  send(room, room.host, { type: 'start', intro: true })
  const [locked, ...others] = room.players
  for (const p of others) send(room, p, { type: 'gotIt' })
  const drop = () => {
    locked.connected = false
    waitForAnswer(room, locked)
  }
  drop()
  t.mock.timers.tick(4_000)
  locked.connected = true
  t.mock.timers.tick(6_000)
  assert.equal(room.phase, 'intro', 'They came back to finish reading')
  drop()
  t.mock.timers.tick(7_000)
  assert.equal(room.phase, 'intro')
  t.mock.timers.tick(2_000)
  assert.equal(room.phase, 'play')
})

test('nobody misses the vote for taking a photo', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_800_000_000_000 })
  const room = lobby('photo', 3)
  room.host.socket = null
  send(room, room.host, { type: 'start' })
  const [camera, ...others] = room.players
  camera.connected = false
  camera.seenAt = Date.now()
  waitForAnswer(room, camera)
  for (const p of others) send(room, p, { type: 'answer', stage: 'write', value: 'pass' })
  t.mock.timers.tick(20_000)
  assert.equal(room.card.stage, 'write', 'The photographer has time to come back')
  t.mock.timers.tick(6_000)
  assert.notEqual(room.card.stage + room.phase, 'writeplay', 'A phone that stays away does not hold everyone up')
})

test('a full-crew game waits for a phone that dropped out while reading the rules', () => {
  const room = lobby('table', 4)
  send(room, room.host, { type: 'start', intro: true })
  const [away, ...others] = room.players
  away.connected = false
  for (const p of others) send(room, p, { type: 'gotIt' })
  assert.equal(room.phase, 'intro')
  assert.throws(() => send(room, room.host, { type: 'begin' }), /offline/)
  assert.equal(room.phase, 'intro', 'A refused start leaves the room as it was')
  away.connected = true
  send(room, away, { type: 'gotIt' })
  assert.equal(room.phase, 'play')
  assert.ok(room.card)
})

test('whoever holds the controls starts the game', () => {
  const room = lobby('quiz', 2)
  room.remote = room.players[0].id
  send(room, room.host, { type: 'start', intro: true })
  send(room, room.players[1], { type: 'gotIt' })
  assert.equal(room.phase, 'intro')
  send(room, room.players[0], { type: 'begin' })
  assert.equal(room.phase, 'play')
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

test('near misses score in Hold It', () => {
  assert.equal(timingPoints(900, 900), 1000, 'The closest time always wins')
  assert.equal(timingPoints(250, 3), 500)
  assert.equal(timingPoints(500, 3), 250)
  assert.equal(timingPoints(501, 3), 0)
})

test('only the last of three or more questions counts double', () => {
  assert.equal(countsDouble('quiz', 7, 7), true)
  assert.equal(countsDouble('quiz', 6, 7), false)
  assert.equal(countsDouble('quiz', 1, 1), false)
  assert.equal(countsDouble('imposter', 3, 3), false)
})

test('majority games need three players', () => {
  for (const game of ['likely', 'dilemma']) {
    const room = lobby(game, 2)
    assert.throws(() => send(room, room.host, { type: 'start' }), /at least 3 players/)
  }
})

// Everyone names the imposter, who then answers with the given guess.
function catchImposter(guess, closeWords = false, dealt = undefined) {
  const room = lobby('imposter', 4)
  if (closeWords) send(room, room.host, { type: 'configure', closeWords: true })
  send(room, room.host, { type: 'start' })
  send(room, room.host, { type: 'vote' })
  if (dealt) [room.card.word, room.card.other] = dealt
  const { imposter, word } = room.card
  const spy = room.players.find(p => p.id === imposter)
  const insiders = room.players.filter(p => p !== spy)
  for (const p of room.players) send(room, p, { type: 'answer', stage: 'vote', value: p === spy ? insiders[0].id : imposter })
  assert.equal(room.phase, 'play')
  assert.equal(room.card.stage, 'steal')
  for (const seat of [room.host, ...room.players]) {
    const view = roomState(room, seat)
    assert.deepEqual(view.lastGuess, { id: imposter })
    if (seat === room.host || (seat === spy && !closeWords)) assert.equal(view.word, undefined, 'The word stays secret')
    if (seat === spy && closeWords) assert.notEqual(view.word, word)
  }
  assert.throws(() => send(room, insiders[0], { type: 'answer', stage: 'steal', value: word }), /Only the imposter/)
  assert.throws(() => send(room, spy, { type: 'answer', stage: 'vote', value: insiders[0].id }), /stage changed/)
  if (guess === undefined) send(room, room.host, { type: 'reveal' })
  else send(room, spy, { type: 'answer', stage: 'steal', value: guess ?? word })
  assert.equal(room.phase, 'reveal')
  const view = roomState(room, room.host)
  assert.equal(Object.keys(view.answers).length, 4, 'The ballot is back for the results')
  assert.ok(Object.values(view.answers).every(id => room.players.some(p => p.id === id)))
  return { view, spy: spy.score, insiders: insiders.map(p => p.score) }
}

test('a caught imposter can steal points by naming the word', () => {
  for (const closeWords of [false, true]) {
    const stolen = catchImposter(null, closeWords)
    assert.equal(stolen.view.lastGuess.right, true)
    assert.deepEqual([stolen.spy, stolen.insiders], [500, [250, 250, 250]])
    for (const guess of ['not the word', undefined]) {
      const safe = catchImposter(guess, closeWords)
      assert.equal(safe.view.lastGuess.right, false)
      assert.deepEqual([safe.spy, safe.insiders], [0, [500, 500, 500]])
    }
  }
})

test('a caught imposter may use another name for the word', () => {
  assert.equal(catchImposter('the chemist', false, ['pharmacy']).view.lastGuess.right, true)
  assert.equal(catchImposter('hospital', false, ['pharmacy']).view.lastGuess.right, false)
  assert.equal(catchImposter('stream', true, ['river', 'stream']).view.lastGuess.right, false, 'their own close word')
})

test('a caught imposter who leaves gives up the last guess', () => {
  const room = lobby('imposter', 4)
  send(room, room.host, { type: 'start' })
  send(room, room.host, { type: 'vote' })
  const spy = room.players.find(p => p.id === room.card.imposter)
  const insiders = room.players.filter(p => p !== spy)
  for (const p of insiders) send(room, p, { type: 'answer', stage: 'vote', value: spy.id })
  leavePlayer(room, spy)
  send(room, room.host, { type: 'reveal' })
  assert.equal(room.phase, 'reveal', 'Nobody is left to guess')
  assert.deepEqual(insiders.map(p => p.score), [500, 500, 500])
})

test('Off Limits gives one player the banned words and a buzzer', () => {
  const small = lobby('describe', 3)
  send(small, small.host, { type: 'start' })
  assert.equal(roomState(small, small.host).referee, undefined, 'Three players all need to guess')

  const room = lobby('describe', 4)
  send(room, room.host, { type: 'start' })
  const judges = new Set()
  for (let turn = 0; turn < 4; turn++) {
    const { referee, performer, word } = roomState(room, room.host)
    assert.equal(word, undefined)
    assert.notEqual(referee, performer)
    judges.add(referee)
    const seat = room.players.find(p => p.id === referee)
    const actor = room.players.find(p => p.id === performer)
    const guesser = room.players.find(p => p !== seat && p !== actor)
    const card = roomState(room, seat)
    assert.equal(card.word, room.card.word)
    assert.equal(card.avoid.length, 3)
    assert.equal(roomState(room, guesser).word, undefined)
    assert.throws(() => send(room, guesser, { type: 'foul', turnIndex: 1 }), /Only the referee/)
    assert.throws(() => send(room, actor, { type: 'perform', turnIndex: 1, solved: true, guesser: referee }), /referee/)
    send(room, seat, { type: 'foul', turnIndex: 1 })
    assert.throws(() => send(room, seat, { type: 'foul', turnIndex: 1 }), /already been marked/)
    send(room, room.host, { type: 'reveal' })
    assert.deepEqual(room.performance.marks, [{ word: card.word, solved: false, foul: true }])
    send(room, room.host, { type: 'next' })
  }
  assert.equal(judges.size, 4, 'Everyone referees once')
})

test('a small group takes two turns each, and the host can choose', () => {
  const total = (size, turns) => {
    const room = lobby('mime', size)
    if (turns) send(room, room.host, { type: 'configure', turns })
    const planned = roomState(room, room.host).total
    send(room, room.host, { type: 'start' })
    const view = roomState(room, room.host)
    assert.equal(view.total, planned)
    assert.equal(room.order.length, planned)
    assert.equal(view.endAt - view.serverNow > 59_000, true, 'A second lap never shortens the turns')
    return planned
  }
  assert.deepEqual([total(2), total(3), total(4), total(3, 1), total(7, 3)], [4, 6, 4, 3, 21])
  const story = lobby('plot', 7)
  send(story, story.host, { type: 'configure', turns: 3 })
  assert.equal(roomState(story, story.host).total, 7, 'A story keeps to twelve pictures')
  const room = lobby('mime', 2)
  assert.throws(() => send(room, room.host, { type: 'configure', turns: 9 }), /how many turns/)
  send(room, room.host, { type: 'game', game: 'quiz' })
  assert.throws(() => send(room, room.host, { type: 'configure', turns: 2 }), /how many turns/)
})

test('turn games name who goes next, and skip anyone who left', () => {
  const room = lobby('mime', 4)
  send(room, room.host, { type: 'start' })
  const [, second] = room.order
  assert.equal(roomState(room, room.host).nextUp, second)
  send(room, room.host, { type: 'reveal' })
  assert.equal(roomState(room, room.players[0]).nextUp, second)
  leavePlayer(room, room.players.find(p => p.id === second))
  assert.notEqual(roomState(room, room.host).nextUp, second)
  const quiz = lobby('quiz', 2)
  send(quiz, quiz.host, { type: 'start' })
  assert.equal(roomState(quiz, quiz.host).nextUp, undefined)
})

test('a turn waits for a player whose phone is offline, and the game ends without one who is gone', () => {
  const room = lobby('mime', 4)
  send(room, room.host, { type: 'start' })
  const [, second, third, fourth] = room.order
  const player = id => room.players.find(p => p.id === id)
  const away = (id, ago) => Object.assign(player(id), { connected: false, seenAt: Date.now() - ago })
  away(second, 1000)
  send(room, room.host, { type: 'reveal' })
  assert.equal(roomState(room, room.host).nextUp, third)
  send(room, room.host, { type: 'next' })
  assert.deepEqual(room.order.slice(1), [third, second, fourth])
  player(second).connected = true
  send(room, room.host, { type: 'reveal' })
  send(room, room.host, { type: 'next' })
  assert.equal(room.performance.performer, second, 'Back in time for their own turn')
  away(fourth, 60_000)
  send(room, room.host, { type: 'reveal' })
  assert.equal(roomState(room, room.host).total, 3)
  send(room, room.host, { type: 'next' })
  assert.equal(room.phase, 'final')
})

test('results can move on by themselves', () => {
  const room = lobby('quiz', 2)
  send(room, room.host, { type: 'configure', rounds: 5 })
  send(room, room.host, { type: 'start' })
  assert.throws(() => send(room, room.players[0], { type: 'autoNext', on: true }), /Only the host/)
  send(room, room.host, { type: 'reveal' })
  assert.equal(room.endAt, 0, 'The host advances by default')
  send(room, room.host, { type: 'autoNext', on: true })
  assert.ok(room.endAt > Date.now() + 10_000)
  send(room, room.host, { type: 'hold' })
  assert.equal(room.endAt, 0, 'Holding stops this countdown only')
  send(room, room.host, { type: 'next' })
  for (let round = 2; round <= 5; round++) {
    assert.deepEqual([room.phase, room.round], ['play', round])
    send(room, room.host, { type: 'reveal' })
    assert.equal(roomState(room, room.players[0]).autoNext, true)
    assert.equal(advanceClock(room, room.endAt - 1), false)
    advanceClock(room, room.endAt)
  }
  assert.equal(room.phase, 'final')
  assert.equal(room.night.played, 1)
  assert.equal(room.endAt, 0, 'The final scores stay up')
})

test('automatic rounds wait for a missing crew', () => {
  const room = lobby('lift', 3)
  send(room, room.host, { type: 'autoNext', on: true })
  send(room, room.host, { type: 'start' })
  send(room, room.host, { type: 'reveal' })
  room.players[0].connected = false
  advanceClock(room, room.endAt)
  assert.deepEqual([room.phase, room.round, room.endAt], ['reveal', 1, 0])
  room.players[0].connected = true
  send(room, room.host, { type: 'next' })
  assert.equal(room.round, 2)
})

test('Callback gives the actor the hint for their own scene and remembers which scene was played', () => {
  for (let game = 0; game < 20; game++) {
    const room = lobby('callback', 4)
    send(room, room.host, { type: 'start' })
    const { scenes, distractors } = room.callback
    const items = [...scenes, ...distractors.flat()].map(scene => scene.item)
    assert.equal(new Set(items).size, items.length, 'Every object appears once, even though it has two scenes')
    while (room.phase !== 'final') {
      const target = room.card.choices[room.card.correct]
      const actor = room.players.find(p => p.id === room.card.actor)
      const card = callbackActions.find(a => a.action === target.action)
      if (room.card.mime) assert.equal(roomState(room, actor).callback.cue.hint, card.hint)
      else {
        send(room, room.host, { type: 'reveal' })
        assert.equal(room.history.callback.recent.at(-1), callbackActions.indexOf(card))
      }
      if (room.phase === 'play') send(room, room.host, { type: 'reveal' })
      send(room, room.host, { type: 'next' })
    }
  }
})

test('Who Said It? lets a small group add a second fact each', () => {
  const room = lobby('whosaid', 3)
  assert.equal(roomState(room, room.host).total, 6)
  send(room, room.host, { type: 'start' })
  const [a, b, c] = room.players
  assert.equal(roomState(room, a).secondFact, true)
  const write = (seat, value, second) => send(room, seat, { type: 'answer', stage: 'write', value, second })
  assert.throws(() => write(a, 'I juggle', '\u200b'), /Write a response/)
  assert.throws(() => write(a, 'I juggle', 'x'.repeat(101)), /Write a response/)
  write(a, 'I juggle', 'I keep bees')
  write(b, 'I sail', ' i SAIL ')
  assert.doesNotMatch(JSON.stringify([room.host, b, c].map(seat => roomState(room, seat))), /bees|juggle/)
  write(c, 'I knit')
  assert.deepEqual(room.facts.map(f => f.text).sort(), ['I juggle', 'I keep bees', 'I knit', 'I sail'])
  const view = roomState(room, b)
  assert.equal(view.total, 4, 'One turn for every fact written')
  for (let turn = 1; turn <= 4; turn++) {
    assert.equal(room.round, turn)
    const { author } = room.facts[turn - 1]
    for (const p of room.players) send(room, p, { type: 'answer', stage: 'vote', value: author })
    assert.equal(room.phase, 'reveal')
    send(room, room.host, { type: 'next' })
  }
  assert.equal(room.phase, 'final')
})

test('Who Said It? keeps one fact each from five players up', () => {
  const room = lobby('whosaid', 5)
  assert.equal(roomState(room, room.host).total, 5)
  send(room, room.host, { type: 'start' })
  const [a, ...others] = room.players
  assert.equal(roomState(room, a).secondFact, undefined)
  send(room, a, { type: 'answer', stage: 'write', value: 'I juggle', second: 'I keep bees' })
  for (const p of others) send(room, p, { type: 'answer', stage: 'write', value: 'Fact from ' + p.id })
  assert.equal(room.facts.length, 5)
})

test('somebody who arrives late plays from the next round', () => {
  const room = lobby('quiz', 2)
  send(room, room.host, { type: 'start' })
  const late = addPlayer(room, 7)
  assert.equal(roomState(room, late).nextRound, true)
  assert.equal(roomState(room, late).prompt, undefined, 'No question before their first round')
  assert.throws(() => send(room, late, { type: 'answer', value: 0 }))
  assert.equal(roomState(room, room.host).lateJoin, true)
  const asleep = Object.assign(addPlayer(room, 8), { connected: false })
  send(room, room.host, { type: 'reveal' })
  send(room, room.host, { type: 'next' })
  assert.ok(room.players.includes(late))
  assert.deepEqual(room.waiting, [asleep], 'A phone that went away keeps waiting')
  send(room, late, { type: 'answer', value: 0 })
  while (room.round < 7) {
    if (room.phase === 'play') send(room, room.host, { type: 'reveal' })
    send(room, room.host, { type: 'next' })
  }
  const last = addPlayer(room, 9)
  assert.equal(roomState(room, last).nextRound, undefined, 'The last round is too late')
})

test('late arrivals get their own turn, unless the game needs its first crew', () => {
  const room = lobby('mime', 4)
  send(room, room.host, { type: 'start' })
  const late = addPlayer(room, 7)
  send(room, room.host, { type: 'reveal' })
  send(room, room.host, { type: 'next' })
  assert.equal(room.order.at(-1), late.id)
  assert.equal(roomState(room, room.host).total, 5)

  const story = lobby('relay', 3)
  send(story, story.host, { type: 'start' })
  const waiting = addPlayer(story, 7)
  assert.equal(roomState(story, waiting).nextRound, undefined)
  advanceClock(story, story.endAt)
  assert.ok(story.waiting.includes(waiting))
})

test('a nickname copied from a clue on screen is not a guess in Who Am I?', () => {
  const room = lobby('identity', 2)
  send(room, room.host, { type: 'start' })
  const [first, second] = room.players
  const dickens = decks.identity.find(card => card.name === 'Charles Dickens')
  const jokic = decks.identity.find(card => card.name === 'Nikola Jokić')
  room.card.identities = { [first.id]: dickens, [second.id]: jokic }
  // The first clue gives the pen name Boz. The Joker comes up only in the last.
  assert.deepEqual(send(room, first, { type: 'answer', value: 'boz' }), { correct: false, shown: true })
  assert.equal(first.answer, undefined)
  room.card.identities[first.id] = decks.identity.find(card => card.name === 'Michael Jackson')
  assert.equal(send(room, first, { type: 'answer', value: 'jackson' }).part, true)
  assert.equal(send(room, first, { type: 'answer', value: 'Johnson' }).part, false)
  assert.equal(first.answer, undefined)
  room.card.identities[first.id] = dickens
  assert.equal(send(room, first, { type: 'answer', value: 'Dickens' }).correct, true)
  room.endAt = Date.now() + 1000
  assert.equal(send(room, second, { type: 'answer', value: 'The Joker' }).shown, true)
  room.endAt = Date.now() + secondsFor('identity') * 1000
  assert.equal(send(room, second, { type: 'answer', value: 'The Joker' }).correct, true, 'before that clue, it shows you know')
})

test('a fact can’t name its author, and a film title can’t name its poster', () => {
  const facts = lobby('whosaid', 4)
  facts.players[0].name = 'May'
  send(facts, facts.host, { type: 'start' })
  assert.throws(() => send(facts, facts.players[0], { type: 'answer', stage: 'write', value: 'My name is May!' }), /your name/)
  send(facts, facts.players[0], { type: 'answer', stage: 'write', value: 'I may own nine umbrellas' })
  assert.equal(facts.players[0].answer, 'I may own nine umbrellas')

  assert.equal(namesPoster('The Last Lighthouses', 'lighthouse'), true)
  assert.equal(namesPoster('Night at the Circus', 'circus'), true)
  assert.equal(namesPoster('A Light in the Fog', 'lighthouse'), false)
  for (const [poster, titles] of Object.entries(filmTitles)) {
    for (const title of titles) assert.equal(namesPoster(title, poster), false, title)
  }
})

test('a Link the Pair clue can’t be a form of one of its places', () => {
  const places = ['Airport', 'Bookstore', 'Beach', 'Fashion show']
  for (const clue of ['Beaches', 'beachball', 'Book store', 'two fashion shows']) assert.ok(linkClue(clue, places).error, clue)
  for (const clue of ['sand', 'Passport', 'Fashion', 'Pages']) assert.equal(linkClue(clue, places).text, clue)
})

test('a phone that slept through the start joins from the next round', () => {
  const room = lobby('quiz', 3)
  const [sleeper] = room.players
  sleeper.connected = false
  send(room, room.host, { type: 'start' })
  assert.equal(room.players.length, 2)
  assert.equal(roomState(room, sleeper).resting, true)
  sleeper.connected = true
  send(room, room.host, { type: 'reveal' })
  send(room, room.host, { type: 'next' })
  assert.ok(room.players.includes(sleeper))
  assert.equal(sleeper.resting, undefined)
})

test('someone who chose to sit out is not pulled back into the game', () => {
  const room = lobby('quiz', 3)
  const [rester] = room.players
  send(room, rester, { type: 'rest', resting: true })
  send(room, room.host, { type: 'start' })
  send(room, room.host, { type: 'reveal' })
  send(room, room.host, { type: 'next' })
  assert.ok(!room.players.includes(rester))
})

test('the host can close a game early with the scores so far', () => {
  const room = lobby('quiz', 2)
  send(room, room.host, { type: 'start' })
  assert.throws(() => send(room, room.host, { type: 'wrapUp' }), /finished early/)
  send(room, room.players[0], { type: 'answer', round: 1, value: room.card.correct ?? 0 })
  send(room, room.host, { type: 'reveal' })
  const scores = room.players.map(p => p.score)
  send(room, room.host, { type: 'next' })
  assert.throws(() => send(room, room.players[0], { type: 'wrapUp' }), /Only the host/)
  send(room, room.host, { type: 'pause' })
  send(room, room.host, { type: 'wrapUp' })
  assert.equal(room.pausedAt, undefined)
  assert.deepEqual([room.phase, room.night.played, roomState(room, room.host).total], ['final', 1, 1])
  assert.deepEqual(room.players.map(p => p.score), scores)
})

test('work cut short by the clock counts for what is done', async () => {
  const { sellLots, validBid } = await import('../shared/bids.mjs')
  assert.equal(validBid('4,5,0'), true)
  assert.equal(validBid('0,0,0'), false)
  assert.equal(validBid('9,9,0'), false)
  assert.equal(sellLots([6, 6, 6], 1, { a: '4,5,0' }).gains.a, 300)
  const { linkGuess } = await import('../shared/links.mjs')
  assert.deepEqual(linkGuess('01,', 2), ['01', ''])
  assert.equal(linkGuess(',', 2), undefined)
  assert.equal(linkGuess('01', 2), undefined)
})

test('the queue goes straight on to the next game’s rules', () => {
  const room = lobby('quiz', 3)
  send(room, room.host, { type: 'queue', games: ['likely', 'rank'] })
  send(room, room.host, { type: 'start' })
  send(room, room.host, { type: 'reveal' })
  send(room, room.host, { type: 'next' })
  send(room, room.host, { type: 'wrapUp' })
  assert.equal(room.phase, 'final')
  const late = addPlayer(room, 7)
  send(room, room.host, { type: 'nextGame', begin: true })
  assert.deepEqual([room.game, room.phase, room.players.length], ['likely', 'intro', 4])
  assert.ok(room.players.includes(late))
  assert.equal(roomState(room, late).canWrapUp, undefined, 'Only the host can finish early')
})

test('a vote can be changed until the last one is in, and only the final pick counts', t => {
  const room = createRoom('dilemma')
  t.after(() => stopClock(room))
  const players = ['Ari', 'Bo', 'Cam'].map((name, avatar) => Object.assign(joinPlayer(room, { type: 'join', name, avatar }), { connected: true }))
  playAction(room, room.host, { type: 'start' })
  const vote = (player, value) => playAction(room, player, { type: 'answer', round: 1, value })
  vote(players[0], 0)
  vote(players[0], 1)
  vote(players[1], 1)
  assert.throws(() => vote(players[1], 7), /Choose one/)
  vote(players[2], 1)
  assert.equal(room.phase, 'reveal')
  assert.deepEqual(players.map(p => p.score), [500, 500, 500])
  assert.throws(() => vote(players[0], 0), /ended/)
})

const crowd = (t, game, size = 3) => {
  const room = createRoom(game)
  t.after(() => stopClock(room))
  const players = Array.from({ length: size }, (_, avatar) =>
    Object.assign(joinPlayer(room, { type: 'join', name: 'P' + avatar, avatar }), { connected: true }))
  return { room, players }
}

test('skipping a writing stage leaves a moment for drafts, and a second press goes at once', t => {
  const { room } = crowd(t, 'punchline')
  playAction(room, room.host, { type: 'start' })
  playAction(room, room.host, { type: 'vote', soon: true })
  assert.equal(room.card.stage, 'write')
  assert.ok(room.endAt - Date.now() < 4000)
  playAction(room, room.host, { type: 'vote', soon: true })
  assert.notEqual(room.card.stage === 'write' && room.phase === 'play', true)
})

test('finishing Bank It early banks the pot', t => {
  const { room } = crowd(t, 'vault')
  playAction(room, room.host, { type: 'start' })
  room.vault.pot = 1500
  room.round = 2
  playAction(room, room.host, { type: 'wrapUp' })
  assert.deepEqual([room.phase, room.vault.bank, room.vault.pot], ['final', 1500, 0])
})

test('the queue stops in the lobby when a Custom only pack has run out', t => {
  const { room } = crowd(t, 'quiz')
  const cards = [{ question: 'Who is late?', choices: ['Ari', 'Bo', 'Cam', 'Dee'], correct: 2 }]
  playAction(room, room.host, { type: 'configure', custom: { mode: 'only', cards } })
  room.customPacks.quiz.used = [0]
  playAction(room, room.host, { type: 'game', game: 'dilemma' })
  playAction(room, room.host, { type: 'queue', games: ['quiz'] })
  playAction(room, room.host, { type: 'start' })
  room.phase = 'final'
  playAction(room, room.host, { type: 'nextGame', begin: true })
  assert.deepEqual([room.game, room.phase], ['quiz', 'lobby'])
})

test('someone sitting out stays out when their phone sleeps through the start', t => {
  const { room, players } = crowd(t, 'quiz', 4)
  playAction(room, players[3], { type: 'rest', resting: true })
  players[3].connected = false
  playAction(room, room.host, { type: 'start' })
  assert.equal(players[3].resting, true)
  assert.equal(players[3].missedStart, undefined)
})
