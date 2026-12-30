import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { belongings } from '../shared/shelf.mjs'
import { lenses } from '../server/lenses.mjs'

test('every object has a picture, a name of its own and three close-ups', () => {
  const ids = new Set(belongings.map(item => item.id))
  assert.equal(ids.size, belongings.length)
  assert.equal(new Set(belongings.map(item => item.label)).size, belongings.length)
  for (const { id } of belongings) {
    assert.ok(existsSync(new URL(`../public/objects/${id}.webp`, import.meta.url)), id)
    const { centers, decoys } = lenses[id]
    assert.equal(centers.length, 3, id)
    assert.ok(centers.flat().every(n => n > 0 && n < 1), id)
    assert.ok(new Set(decoys.filter(other => other !== id && ids.has(other))).size >= 3, id)
  }
  assert.equal(Object.keys(lenses).length, belongings.length)
})

test('the five groups hold the same number of objects', () => {
  const sizes = Object.values(Object.groupBy(belongings, item => item.pack)).map(group => group.length)
  assert.equal(sizes.length, 5)
  assert.equal(new Set(sizes).size, 1)
})
