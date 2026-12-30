import {givesItselfAway, isFamiliar} from '../server/decks/quiz-known.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decks, take } from '../server/deal.mjs'
import { famousCities, obscureCities } from '../server/decks/city-levels.mjs'
import { everydayHabits } from '../server/decks/likely-levels.mjs'
import { isWidelyKnown, lesserKnown } from '../server/decks/identity-levels.mjs'

test('every listed city exists and has one level', () => {
  const names = new Set(decks.atlas.map(city => city.name))
  for (const name of [...famousCities, ...obscureCities]) assert.ok(names.has(name), name)
  for (const name of famousCities) assert.ok(!obscureCities.has(name), name)
})

test('City Drop starts with cities people can place, and still reaches them all', () => {
  const room = { game: 'atlas', players: [] }
  const seen = []
  while (seen.length < decks.atlas.length) {
    room.round = seen.length % 5 + 1
    seen.push(take(room, 1)[0].name)
  }
  assert.equal(new Set(seen).size, decks.atlas.length)
  const firstGames = seen.slice(0, 60)
  assert.ok(!firstGames.some(name => obscureCities.has(name)))
  assert.ok(firstGames.filter((_, i) => i % 5 < 2).every(name => famousCities.has(name)))
  assert.ok(firstGames.some(name => !famousCities.has(name)))
})

test('Who Am I? saves the names that only fans know, unless the host asks for them', () => {
  const names = new Set(decks.identity.map(card => card.name))
  for (const name of lesserKnown) assert.ok(names.has(name), name)

  const mixed = { game: 'identity', round: 1, players: [] }
  for (let i = 0; i < 100; i++) assert.ok(take(mixed, 6).every(isWidelyKnown))

  const chosen = { game: 'identity', round: 1, players: [], settings: { identity: { topics: ['Olympians'] } } }
  assert.ok(take(chosen, 6).every(card => card.category === 'Olympians'))
})

test('Most Likely opens with everyday habits, and still reaches every card', () => {
  const room = { game: 'likely', players: [] }
  const seen = []
  for (let i = 0; i < 340; i++) {
    room.round = i % 5 + 1
    seen.push(take(room, 1)[0])
  }
  assert.equal(new Set(seen).size, 340)
  for (let i = 0; i < 100; i++) assert.equal(everydayHabits.has(seen[i]), i % 5 !== 2)
})

test('a trivia category deals familiar reference questions before the rest', () => {
  const songs = decks.quiz.filter(card => card.category === 'Chart hits')
  const familiar = songs.filter(card => card.familiar).length
  assert.ok(familiar > 500 && familiar < songs.length / 2)
  const room = {game: 'quiz', round: 1, settings: {quiz: {topics: ['Chart hits'], difficulty: 'hard'}}}
  const dealt = Array.from({length: 100}, () => take(room, 1)[0])
  const reference = dealt.findIndex(card => !card.priority)
  assert.ok(reference > 0 && dealt.slice(reference).every(card => card.familiar))
})

test('a longer film title is not mistaken for a familiar one', () => {
  const card = (category, question) => ({category, question, choices: ['Someone'], correct: 0})
  assert.ok(isFamiliar(card('Movies', 'Who joined Tom Hanks in the cast of “Big” (1988)?')))
  assert.ok(isFamiliar(card('Movies', 'In which decade did Mike Myers star in “Shrek 2”?')))
  assert.ok(!isFamiliar(card('Movies', 'Who joined Lily Tomlin in the cast of “Big Business” (1988)?')))
  assert.ok(!isFamiliar(card('World cities', 'In which country could you visit Porto Velho?')))
})

test('trivia that gives away its own answer comes after everything else', () => {
  const card = (question, ...choices) => ({question, choices, correct: 0})
  assert.ok(givesItselfAway(card('What do you call a passage between rooms or between buildings?', 'Passageway', 'Toolbox', 'Plaid', 'Lifesaver')))
  assert.ok(!givesItselfAway(card('What do you call the bony skeleton of the head?', 'Skull', 'Fuzz', 'Capsule', 'Bulb')))
  assert.ok(!givesItselfAway(card('Which Swedish lake is the largest?', 'Swedish Vänern', 'Swedish Vättern', 'Mälaren', 'Siljan')))

  const obvious = decks.quiz.filter(card => card.category === 'Human body' && card.obvious && card.difficulty === 'hard')
  const hard = decks.quiz.filter(card => card.category === 'Human body' && card.difficulty === 'hard')
  assert.ok(obvious.length)
  const room = {game: 'quiz', round: 1, settings: {quiz: {topics: ['Human body'], difficulty: 'hard'}}}
  const dealt = Array.from({length: hard.length}, () => take(room, 1)[0])
  assert.equal(new Set(dealt).size, hard.length)
  assert.ok(dealt.slice(-obvious.length).every(card => card.obvious))
})
