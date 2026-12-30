import { randomInt, shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'

export const mosaicColumns = room => room.settings?.mosaic?.columns ?? 6

function exchange(tiles, a, b) {
  const piece = tiles[a]
  tiles[a] = tiles[b]
  tiles[b] = piece
}

export function mosaicDeal(room) {
  const [scene] = take(room, 1)
  const columns = mosaicColumns(room)
  const size = columns * (columns * 2 / 3)
  const tiles = shuffle(Array.from({ length: size }, (_, i) => i))
  // Move every initially correct piece. Its unique matching tile is at
  // this slot, so exchanging it with any other slot leaves both loose.
  for (let i = 0; i < size; i++) {
    if (tiles[i] === i) exchange(tiles, i, (i + 1 + randomInt(size - 1)) % size)
  }
  return { prompt: scene.title, clean: true, mosaic: { scene: scene.id, tiles, placed: {} } }
}

export function mosaicMove(room, player, { round, slots, pieces }) {
  check(room.game === 'mosaic' && room.phase === 'play' && round === room.round, 'That puzzle has closed.')
  check(room.players.includes(player) && player.token !== null, 'Join as a player to place pieces.')
  const board = room.card.mosaic
  const pair = values => Array.isArray(values) && values.length === 2 && values[0] !== values[1] &&
    [...values].every(i => Number.isInteger(i) && i >= 0 && i < board.tiles.length)
  check(pair(slots) && pair(pieces), 'Choose two different pieces.')
  // Check only the chosen pair. A simultaneous placement elsewhere on
  // the board needn't interrupt this player's move.
  const [a, b] = slots
  check(board.tiles[a] === pieces[0] && board.tiles[b] === pieces[1], 'Those pieces moved. Pick again.')
  check(board.tiles[a] !== a && board.tiles[b] !== b, 'That piece is already in place.')
  if (pieces[0] !== b && pieces[1] !== a) {
    // Hints are free. Only a rejected fit breaks a clean solve. Never
    // identify who missed, or count a stale tap on a teammate's move.
    room.card.clean = false
    return { correct: false }
  }

  const tiles = [...board.tiles]
  exchange(tiles, a, b)
  const matched = slots.filter(i => tiles[i] === i)
  const id = player.id
  const placed = { ...board.placed, [id]: (board.placed[id] ?? 0) + matched.length }
  room.card.mosaic = { ...board, tiles, placed, last: { id, slots: matched } }
  return { correct: true }
}

export function mosaicScore(room) {
  // An early reveal displays the reference image but preserves the real
  // board and the credit for every piece the group placed.
  const { mosaic } = room.card
  const total = mosaic.tiles.length
  const hits = mosaic.tiles.filter((piece, i) => piece === i).length
  if (hits < total) room.card.mosaic = { ...mosaic, missed: total - hits }
  else if (room.card.clean) room.card.mosaic = { ...mosaic, clean: true }
  room.team = { hits, total, perfect: Number(hits === total) }
}
