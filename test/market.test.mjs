import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { marketDeal, marketView } from '../server/market.mjs'
import { stalls } from '../shared/market.mjs'

test('every market stall has its own icon', async () => {
  const screen = await readFile(new URL('../src/play/Market.tsx', import.meta.url), 'utf8')
  const shops = screen.match(/const shops=\{([\s\S]*?)\}/)[1]
  const names = [...shops.matchAll(/(?:^|,)\s*'?([\w ]+?)'?(?=[:,]|$)/g)].map(match => match[1])
  assert.deepEqual(new Set(names), new Set(stalls))
  assert.equal(new Set(stalls).size, stalls.length)
})

test('every market map shows 16 different stalls and one of them fits all clues', () => {
  for (let i = 0; i < 120; i++) {
    const players = Array.from({ length: 2 + i % 4 }, (_, id) => ({ id, connected: true }))
    const room = { game: 'market', round: 1 + i % 4, players, history: {}, settings: {} }
    room.card = marketDeal(room)
    assert.equal(new Set(room.card.board).size, 16)
    const { hints } = marketView(room, players[0], true).market
    const fits = room.card.board.keys().filter(spot => hints.every(hint => hint.spots.includes(spot)))
    assert.deepEqual([...fits], [room.card.correct])
  }
})

test('market clues rarely repeat a kind', () => {
  let repeats = 0
  for (let i = 0; i < 200; i++) {
    const players = Array.from({ length: 4 }, (_, id) => ({ id, connected: true }))
    const { clues } = marketDeal({ game: 'market', round: 2, players, history: {}, settings: {} })
    assert.equal(clues.length, 4)
    if (new Set(clues.map(clue => clue.kind)).size < 4) repeats++
  }
  assert.ok(repeats < 20, repeats + ' of 200 maps')
})
