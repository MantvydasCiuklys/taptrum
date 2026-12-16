import { belongings } from '../shared/shelf.mjs'
import { randomInt, shuffle, take } from './deal.mjs'
import { lenses } from './lenses.mjs'
import { check } from './validation.mjs'

const objects = new Set(belongings.map(item => item.id))
export const lensColumns = room => room.settings?.lens?.columns ?? 4

function closeUp({ id: item }) {
  const { centers, decoys } = lenses[item]
  const center = centers[randomInt(centers.length)]
  const others = [...new Set(decoys)].filter(id => id !== item && objects.has(id))
  const choices = shuffle(others).slice(0, 3)
  if (choices.length < 3) {
    const rest = [...objects].filter(id => id !== item && !choices.includes(id))
    choices.push(...shuffle(rest).slice(0, 3 - choices.length))
  }
  return { item, center, choices: shuffle([item, ...choices]), removed: [] }
}

export function lensDeal(room) {
  const tiles = take(room, lensColumns(room) ** 2).map(closeUp)
  return { lens: { tiles } }
}

export function lensView(room, seat) {
  const { lens } = room.card
  if (seat !== room.host) return lens
  return { ...lens, tiles: lens.tiles.map(tile => ({ ...tile, choices: [] })) }
}

export function uncover(room, player, { round, slot, pick, misses }) {
  check(room.game === 'lens' && room.phase === 'play' && round === room.round, 'That board has closed.')
  check(room.players.includes(player) && player.token !== null, 'Join as a player to make a guess.')
  const { tiles } = room.card.lens
  check(Number.isInteger(slot) && slot >= 0 && slot < tiles.length, 'Choose a picture.')
  const tile = tiles[slot]
  // Two phones may have the same close-up open. Only a change to this
  // picture invalidates the pick. A stale guess never costs another star.
  check(tile.stars === undefined, 'That picture is already open. Choose another one.')
  check(misses === tile.removed.length, 'Someone just tried this picture. Take another look.')
  check(Number.isInteger(pick) && pick >= 0 && pick < tile.choices.length &&
    !tile.removed.includes(pick), 'Choose one of the remaining objects.')

  const correct = tile.choices[pick] === tile.item
  const updated = { ...tile }
  if (correct) {
    updated.stars = 3 - misses
    updated.by = player.id
  } else {
    updated.removed = [...tile.removed, pick]
    if (updated.removed.length === 3) updated.stars = 0
  }
  const next = tiles.slice()
  next[slot] = updated
  room.card.lens = { tiles: next, last: slot }
  return { correct }
}
