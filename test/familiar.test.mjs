import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decks, take } from '../server/deal.mjs'
import { famousCities, obscureCities } from '../server/decks/city-levels.mjs'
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
