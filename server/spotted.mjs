import { completed } from '../shared/spotted.mjs'
import { shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'

// Keep the board on the seat. A reconnect restores it, while a new
// arrival draws from the same twelve prompts without consuming the deck.
export function spottedJoin(player, pool) {
  player.spotted = { card: shuffle(pool).slice(0, 9), marked: [], swapped: false }
}

export function spottedDeal(room) {
  const moments = take(room, 12)
  const pool = moments.map(moment => moment.prompt)
  for (const player of room.players) spottedJoin(player, pool)
  return { prompt: moments[0].category, pool }
}

// A marked card counts toward the room's total after the guest leaves.
// Retain only aggregate counts, even in a long game with many drop-ins.
export function archiveSpotted(room, seat) {
  const marked = seat.spotted?.marked
  if (!marked?.length) return
  const lines = completed(marked).length
  const totals = room.card.archived ??= { cards: 0, marks: 0, lines: 0, withLine: 0 }
  totals.cards++
  totals.marks += marked.length
  totals.lines += lines
  if (lines) totals.withLine++
}

export function spottedView(room, seat) {
  const { prompt, last } = room.card
  const stats = room.players.filter(p => p.token !== null || room.phase === 'final').map(({ id, spotted }) => ({
    id, hits: spotted.marked.length, lines: completed(spotted.marked).length,
  }))
  const spotted = { stats, ...seat.spotted }
  if (room.card.archived) spotted.archived = room.card.archived
  if (last && stats.some(p => p.id === last.id)) spotted.last = last
  return { prompt, spotted }
}

export function spottedMove(room, player, { round, slot, prompt, op }) {
  check(room.game === 'spotted' && room.phase === 'play' && round === room.round, 'That game has ended.')
  check(room.players.includes(player) && player.token !== null, 'Join as a player to mark a card.')
  const board = player.spotted
  check(Number.isInteger(slot) && slot >= 0 && slot < board.card.length, 'Choose a square.')
  check(board.card[slot] === prompt, 'That square has changed. Pick again.')
  const marked = board.marked.includes(slot)
  if (op === 'swap') {
    check(!board.swapped, 'You’ve already redrawn a square.')
    check(!marked, 'Choose an unmarked square.')
    const [replacement] = shuffle(room.card.pool.filter(text => !board.card.includes(text)))
    board.card[slot] = replacement
    board.swapped = true
    return
  }

  // Repeated deliveries set the requested state without replaying the
  // announcement or overwriting a newer mark from another player.
  check(op === 'mark' || op === 'clear', 'Choose whether to mark or clear a square.')
  if (marked === (op === 'mark')) return
  if (op === 'clear') {
    board.marked = board.marked.filter(i => i !== slot)
    const last = room.card.last
    if (last?.id === player.id && last.prompt === prompt) delete room.card.last
    return
  }
  const before = completed(board.marked).length
  board.marked.push(slot)
  room.card.last = { id: player.id, prompt, newLines: completed(board.marked).length - before }
}
