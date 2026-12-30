import { cleanText } from '../shared/input.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { guessWord, sameAnswer, sameIdea, sameWord, solvesWord } from '../server/guessing.mjs'
import { syncAnswer } from '../server/classics.mjs'
import { decks } from '../server/deal.mjs'
import { wordAliases } from '../server/decks/word-aliases.mjs'
import { createRoom, InvalidAction, joinPlayer, leavePlayer, playAction, revealIfComplete, roomState } from '../server/rooms.mjs'

function start(size) {
  const room = createRoom('echo')
  Object.assign(room.host, { connected: true, seenAt: Date.now() })
  for (let i = 0; i < size; i++) {
    Object.assign(joinPlayer(room, { type: 'join', name: 'P' + i, avatar: i }), { connected: true, seenAt: Date.now() })
  }
  send(room, room.host, { type: 'start' })
  room.card.word = 'lighthouse'
  return room
}

const send = (room, seat, action) => playAction(room, seat, {
  round: room.round, stage: room.card?.stage, position: roomState(room, seat).position, ...action,
})
const answer = (room, player, value) => send(room, player, { type: 'answer', value })
const view = (room, seat) => JSON.parse(JSON.stringify(roomState(room, seat)))
const guessers = room => room.players.filter(p => room.card.guessers.includes(p.id))
const writers = room => room.players.filter(p => !room.card.guessers.includes(p.id))

test('everyone guesses once, in pairs when the group is big', () => {
  for (const [size, rounds, pair] of [[4, 4, 1], [7, 7, 1], [8, 4, 2], [9, 5, 2], [12, 6, 2]]) {
    const room = start(size)
    assert.equal(view(room, room.host).total, rounds, `${size} players`)
    const turns = []
    while (room.phase !== 'final') {
      assert.ok(room.card.guessers.length <= pair)
      turns.push(...room.card.guessers)
      writers(room).forEach((p, i) => answer(room, p, 'clue' + i))
      guessers(room).forEach(p => answer(room, p, ''))
      assert.equal(room.phase, 'reveal')
      send(room, room.host, { type: 'next' })
    }
    assert.deepEqual(turns.sort(), room.players.map(p => p.id).sort())
  }
})

test('matching clues vanish and only surviving ones reach the guesser', () => {
  const room = start(5)
  const [a, b, c, d] = writers(room), [guesser] = guessers(room)
  answer(room, a, 'Boats')
  answer(room, b, 'boat')
  answer(room, c, 'Beam')
  answer(room, d, 'coast')
  assert.equal(room.card.stage, 'solve')
  const seen = view(room, guesser)
  assert.deepEqual(seen.echo.clues.map(clue => clue.text).sort(), ['Beam', 'coast'])
  assert.equal(seen.echo.lost, 2)
  assert.ok(seen.echo.clues.every(clue => !clue.by), 'Authors stay hidden until the reveal')
  assert.equal(view(room, a).echo.echoed, true)
  assert.equal(view(room, c).echo.echoed, undefined)
  answer(room, guesser, 'the light house')
  assert.equal(room.phase, 'reveal')
  assert.deepEqual([guesser, a, b, c, d].map(p => p.gain), [300, 0, 0, 200, 200])
  assert.deepEqual(view(room, room.host).echo.echoes.map(echo => echo.by.length), [2])
})

test('the word never reaches the shared screen or a guesser before the reveal', () => {
  const room = start(8)
  const hidden = (seats = [room.host, ...guessers(room)]) => seats.forEach(seat =>
    assert.ok(!JSON.stringify(roomState(room, seat)).includes('lighthouse')))
  hidden()
  assert.equal(view(room, writers(room)[0]).word, 'lighthouse')
  writers(room).forEach((p, i) => answer(room, p, 'clue' + i))
  hidden()
  const [first, second] = guessers(room)
  assert.equal(answer(room, first, 'lighthouse'), undefined, 'A guess isn’t marked before both are in')
  hidden([room.host, second])
})

test('each of two guessers scores alone, and writers share in both', () => {
  const room = start(8)
  const [first, second] = guessers(room), crew = writers(room)
  crew.forEach((p, i) => answer(room, p, 'clue' + i))
  answer(room, first, 'lighthouse')
  answer(room, second, 'pier')
  assert.deepEqual([first.gain, second.gain, crew[0].gain], [300, 0, 100])
})

test('a clue is one word that does not give the answer away', () => {
  const room = start(4)
  const [writer] = writers(room), [guesser] = guessers(room)
  for (const bad of ['', ' ', 'two words', 'light', 'House', 'lighthouses', '!!!', 'x'.repeat(25), 5, null]) {
    assert.throws(() => answer(room, writer, bad), InvalidAction, String(bad))
  }
  assert.throws(() => answer(room, guesser, 'beam'), InvalidAction)
  answer(room, writer, 'sea-side')
  assert.equal(view(room, writer).answer, 'sea-side')
})

test('writers can’t guess, and a lost guesser never strands the game', () => {
  const room = start(6)
  const [guesser] = guessers(room)
  const crew = writers(room)
  crew.forEach((p, i) => i && answer(room, p, 'clue' + i))
  leavePlayer(room, guesser)
  revealIfComplete(room)
  assert.equal(room.phase, 'reveal', 'Nobody writes clues for an empty seat')
  assert.ok(crew.every(p => p.gain === 0))
  const next = room.echo.turns[1][0]
  leavePlayer(room, room.players.find(p => p.id === next))
  assert.equal(view(room, room.host).total, 5, 'A departed guesser’s turn is dropped')
  send(room, room.host, { type: 'next' })
  assert.ok(!room.card.guessers.includes(next))
  assert.throws(() => { room.card.stage = 'solve'; answer(room, writers(room)[0], 'lighthouse') }, InvalidAction)
})

test('small slips in a guess still count, but different words don’t', () => {
  for (const [guess, word] of [['Light-House', 'lighthouse'], ['lighthouses', 'lighthouse'], ['lighthosue', 'lighthouse'],
    ['tv', 'television'], ['slipper', 'slippers'], ['baloon', 'balloon'], ['umbrela', 'umbrella'],
    ['penguinn', 'penguin'], ['butterflies', 'butterfly'], ['cherry pie', 'cherry pies'], ['Lodz', 'Łódź'], ['smorrebrod', 'smørrebrød']]) assert.ok(sameWord(guess, word), guess)
  for (const [guess, word] of [['mouse', 'house'], ['cattle', 'castle'], ['tent', 'ten'], ['', 'dog'], ['lower', 'flower'],
    ['plane', 'planet'], ['plant', 'planet'], ['money', 'monkey'], ['bride', 'bridge'], ['batter', 'battery'],
    ['baker', 'bakery'], ['bleach', 'beach'], ['desert', 'dessert'], ['diner', 'dinner']]) {
    assert.ok(!sameWord(guess, word), guess)
  }
})

test('In Sync matches people who meant the same thing', () => {
  for (const [a, b] of [['Dogs', 'dog'], ['berry', 'Berries'], ['7', 'seven'], ['TV', 'television'], ['gray', 'Grey'],
    ['mum', 'Mom'], ['ice cream', 'Ice-Cream'], ['the beach', 'beach'], ['chocolat', 'chocolate'], ['šuo', 'suo']]) {
    assert.equal(sameAnswer(a, b), sameAnswer(b, a), a)
    if (a !== 'chocolat') assert.ok(sameAnswer(a, b), a)
  }
  for (const [a, b] of [['cat', 'car'], ['7', '17'], ['room 101', 'room 1001'], ['one', 'ten'], ['bus', 'bun'], ['red', 'read'], ['Кот', 'Кит']]) {
    assert.ok(!sameAnswer(a, b), a)
  }
})

test('In Sync matches different words for one idea', () => {
  for (const [a, b] of [['Mom', 'my mother'], ['a film', 'The movies'], ['swim', 'going swimming'], ['brush your teeth', 'Brushing teeth'],
    ['sun cream', 'Sunscreen'], ['the USA', 'America'], ['puppies', 'dog'], ['cry', 'crying']]) {
    assert.ok(sameIdea(a, b) && sameIdea(b, a), a)
    assert.ok(!sameAnswer(a, b), a + ' stays apart in other games')
  }
  for (const [a, b] of [['bowl', 'bowling'], ['ear', 'earring'], ['wash', 'watch'], ['a', 'the'], ['king', 'kin'], ['go', 'going out']]) {
    assert.ok(!sameIdea(a, b), a)
  }
  const room = { card: { matches: [] } }
  for (const [id, text] of [['a', 'Mom'], ['b', 'mother'], ['c', 'moms'], ['d', 'dad']]) syncAnswer(room, { id }, text)
  assert.deepEqual(room.card.matches, [{ text: 'Mom', also: ['mother'], ids: ['a', 'b', 'c'] }, { text: 'dad', ids: ['d'] }])
})

test('a drawing guess forgives a plural or a slip, and a near miss stays private', () => {
  const guess = (card, text) => {
    const room = { game: 'draw', card, drawer: 'artist', guesses: [], players: [{ id: 'artist', gain: 0 }, { id: 'a', gain: 0 }] }
    const reply = guessWord(room, room.players[1], text, 900)
    return [reply.correct, !!reply.close, room.guesses.length, room.players[1].gain]
  }
  assert.deepEqual(guess('cat', 'Cats'), [true, false, 1, 900])
  assert.deepEqual(guess('balloon', 'baloon'), [true, false, 1, 900])
  assert.deepEqual(guess('castle', 'castel'), [true, false, 1, 900])
  assert.deepEqual(guess('planet', 'plamet'), [false, true, 0, 0])
  assert.deepEqual(guess('planet', 'moon'), [false, false, 1, 0])
})

test('the round ends at once when the only guesser leaves mid-guess', () => {
  const room = start(5)
  writers(room).forEach((p, i) => answer(room, p, 'clue' + i))
  assert.equal(room.card.stage, 'solve')
  leavePlayer(room, guessers(room)[0])
  revealIfComplete(room)
  assert.equal(room.phase, 'reveal')
})

test('writers keep their full share when half of a guessing pair has gone', () => {
  const lone = room => {
    const crew = writers(room).filter(p => p.token !== null)
    crew.forEach((p, i) => p.answer === undefined && room.card.stage === 'write' && answer(room, p, 'clue' + i))
    const guesser = guessers(room).find(p => p.token !== null)
    answer(room, guesser, room.card.word)
    assert.equal(room.phase, 'reveal')
    return crew[0].gain
  }
  // They left before the round was dealt.
  const early = start(9)
  const partner = early.echo.turns[1][0]
  writers(early).forEach((p, i) => answer(early, p, 'clue' + i))
  guessers(early).forEach(p => answer(early, p, ''))
  leavePlayer(early, early.players.find(p => p.id === partner))
  send(early, early.host, { type: 'next' })
  assert.equal(early.card.guessers.length, 1)
  assert.equal(lone(early), 200)
  // They left while the clues were being written.
  const late = start(8)
  leavePlayer(late, guessers(late)[0])
  assert.equal(lone(late), 200)
})

test('plurals cancel, however they are spelled', () => {
  for (const [one, many] of [['box', 'boxes'], ['berry', 'berries'], ['horse', 'horses'], ['cookie', 'Cookies'], ['dish', 'dishes'], ['cat', 'cats']]) {
    const room = start(4)
    const [a, b, c] = writers(room)
    answer(room, a, one)
    answer(room, b, many)
    answer(room, c, 'glass')
    assert.deepEqual(room.card.clues.map(clue => clue.text), ['glass'], many)
  }
  const room = start(4)
  ;['car', 'care', 'glas'].forEach((clue, i) => answer(room, writers(room)[i], clue))
  assert.equal(room.card.clues.length, 3, 'Different words both survive')
})

test('short words only refuse clues that really contain them', () => {
  const tryClue = (word, clue) => {
    const room = start(4)
    room.card.word = word
    answer(room, writers(room)[0], clue)
  }
  for (const [word, clue] of [['ant', 'plant'], ['owl', 'bowl'], ['cat', 'education'], ['seal', 'sea'], ['hotel', 'hot']]) {
    assert.doesNotThrow(() => tryClue(word, clue), `${clue} for ${word}`)
  }
  for (const [word, clue] of [['ant', 'ants'], ['ant', 'anthill'], ['cat', 'Cat'], ['iceberg', 'ice'], ['butterfly', 'fly'],
    ['fire', 'campfire'], ['pie', 'pies'], ['berry', 'berries'], ['box', 'boxes'], ['ice cream', 'cream']]) {
    assert.throws(() => tryClue(word, clue), InvalidAction, `${clue} for ${word}`)
  }
})

test('a clue has to be visible', () => {
  const room = start(4)
  for (const blank of ['\u3164', '\u200b', '\uffa0', '\u2060']) {
    assert.throws(() => answer(room, writers(room)[0], blank), InvalidAction)
  }
})

test('another name for the word solves No Echo and nothing else', () => {
  for (const [guess, word] of [
    ['lift', 'elevator'], ['Moustache', 'mustache'], ['the grinch', 'the Grinch'], ['Christmas lights', 'fairy lights'],
    ['skates', 'ice skates'], ['Petrol station', 'gas station'], ['Advent calender', 'Advent calendar'], ['pyjamas', 'pajamas'],
  ]) assert.ok(solvesWord(guess, word), guess)
  assert.ok(!solvesWord('escalator', 'elevator'))
  assert.ok(!solvesWord('', 'elevator'))
  assert.ok(!sameWord('tree', 'Christmas tree'), 'A drawing of a Christmas tree still needs both words')

  const known = new Set(decks.echo.map(word => word.normalize('NFKD').toLowerCase().replace(/^the /, '').replace(/[^a-z]/g, '')))
  for (const [word, names] of Object.entries(wordAliases)) {
    assert.ok(known.has(word), word + ' is in the deck')
    assert.ok(names.length && names.every(name => /^[a-z]+$/.test(name)), word)
  }
})

test('names keep Korean letters typed on their own, and full-width letters are folded', () => {
  assert.equal(cleanText('ㅋㅋㅋ 김민수', 16), 'ㅋㅋㅋ 김민수')
  assert.equal(cleanText('Ａｎａ\u202e  ㅎㅎ', 16), 'Ana ㅎㅎ')
  assert.equal(cleanText('Vakare\u0307', 16), 'Vakarė')
})
