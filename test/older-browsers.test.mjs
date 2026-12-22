import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

test('functions that older TVs lack behave like the real ones', async () => {
  const real = { at: Array.prototype.at, stringAt: String.prototype.at, hasOwn: Object.hasOwn }
  delete Array.prototype.at
  delete String.prototype.at
  delete Object.hasOwn
  await import('../src/olderBrowsers.ts')
  try {
    assert.notEqual(Array.prototype.at, real.at)
    for (const index of [0, 1, -1, -3, 3, -4, 1.7, NaN, undefined]) {
      assert.equal([4, 5, 6].at(index), real.at.call([4, 5, 6], index))
      assert.equal('abc'.at(index), real.stringAt.call('abc', index))
    }
    assert.equal(Object.hasOwn({ a: 1 }, 'a'), true)
    assert.equal(Object.hasOwn({ a: 1 }, 'toString'), false)
    assert.deepEqual(Object.keys([]), [])
  } finally {
    Array.prototype.at = real.at
    String.prototype.at = real.stringAt
    Object.hasOwn = real.hasOwn
  }
})

test('they load before everything else, and the build keeps their fallbacks', () => {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
  assert.match(read('../src/main.tsx'), /^import '\.\/olderBrowsers'/)
  assert.match(read('../vite.config.ts'), /target:\['chrome85'/)
})
