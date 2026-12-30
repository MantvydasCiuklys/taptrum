import assert from 'node:assert/strict'
import { test } from 'node:test'
import { games } from '../shared/games.mjs'
import { backdrop } from '../shared/music.mjs'

test('background music plays between rounds, softly while people think, and never over a listening game', () => {
  for (const game of Object.keys(games)) assert.equal(backdrop({ game, phase: 'lobby' }), 'bright', game)
  assert.equal(backdrop({ game: 'quiz', phase: 'intro' }), 'soft')
  assert.equal(backdrop({ game: 'quiz', phase: 'play' }), 'soft')
  assert.equal(backdrop({ game: 'quiz', phase: 'final' }), 'bright')
  for (const game of ['mix', 'intro', 'setlist', 'dub']) {
    for (const phase of ['intro', 'play', 'reveal']) assert.equal(backdrop({ game, phase }), null, game)
  }
  assert.equal(backdrop({ game: 'describe', phase: 'play' }), null, 'People are talking')
  assert.equal(backdrop({ game: 'describe', phase: 'reveal' }), 'soft')
})
