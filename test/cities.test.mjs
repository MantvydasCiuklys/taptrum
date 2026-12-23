import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decks, take } from '../server/deal.mjs'
import { famousCities, obscureCities } from '../server/decks/city-levels.mjs'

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
