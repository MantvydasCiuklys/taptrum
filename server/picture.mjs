import { shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'
import { pictureCells, pictureHits, pictureValid } from '../shared/picture.mjs'

export function pictureDeal(room) {
  const columns = room.settings?.picture?.columns ?? 3
  const items = take(room, columns + 1).map(piece => piece.id)
  const target = shuffle([...pictureCells(columns)]).slice(0, items.length).join('')
  // If the next guide is reconnecting, let a later guide go first. The
  // missing player retains a turn. crewShortage holds the last turn open.
  const cursor = room.round - 1
  const next = room.order.findIndex((id, i) => i >= cursor && room.players.some(p =>
    p.id === id && p.token !== null && (p.socket || p.connected)))
  if (next > cursor) {
    const waiting = room.order[cursor]
    room.order[cursor] = room.order[next]
    room.order[next] = waiting
  }
  room.team ??= { hits: 0, total: 0, perfect: 0 }
  return { items, target, guide: room.order[cursor], columns }
}

export function pictureSubmit({ card }, player, value) {
  check(player.token !== null && player.id !== card.guide, 'Only builders can submit pictures.')
  // A board cut short by the clock counts for the pieces already placed.
  check(pictureValid(value, card.columns, true) && /[^.]/.test(value), 'Put each piece in a different square.')
  player.answer = value
}

export function pictureScore({ card, team, players }) {
  // Freeze the gallery at reveal. Later disconnects cannot change the
  // score. A player who leaves before submitting has no picture to compare.
  card.rows = players
    .filter(p => p.id !== card.guide && (p.answer !== undefined || (p.token !== null && (p.socket || p.connected))))
    .map(p => ({ id:p.id, board:p.answer, hits:pictureHits(p.answer, card.target) }))
  const hits = card.rows.reduce((sum, row) => sum + row.hits, 0)
  const total = card.rows.length * card.items.length
  team.hits += hits
  team.total += total
  if (total && hits === total) team.perfect++
}

export function pictureView({ card, team }, seat, reveal) {
  const { guide, items, columns } = card
  const collage = { guide, items, columns }
  if (reveal || seat.id === guide) collage.target = card.target
  if (reveal) collage.rows = card.rows
  return { prompt:'', team, collage, answer:seat.answer }
}
