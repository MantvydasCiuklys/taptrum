import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { games } from '../shared/games.mjs'

// src/GameArt.tsx picks one of these by how large the picture is drawn.
test('every game has its picture in all three sizes', () => {
  const missing = Object.keys(games)
    .flatMap(id => ['', '256/', '720/'].map(folder => `public/games/${folder}${id}.webp`))
    .filter(path => !existsSync(new URL('../' + path, import.meta.url)))
  assert.deepEqual(missing, [])
})
