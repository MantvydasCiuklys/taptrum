import { shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'

export function pollDeal(room) {
  const [card] = take(room, 1)
  return { ...card, rows: shuffle(card.rows) }
}

export function pollSubmit(room, player, value) {
  check(typeof value === 'string' && /^[0-3]{4}$/.test(value) && new Set(value).size === 4,
    'Rank each choice exactly once.')
}

export function pollScore({ card, players }) {
  const voters = players.filter(p => p.answer !== undefined)
  const totals = card.rows.map(() => 0)
  for (const player of voters) {
    player.gain = 0
    const order = Array.from(player.answer, Number)
    for (const [i, item] of order.entries()) {
      totals[item] += i
      for (let j = i + 1; j < order.length; j++) {
        if (card.rows[item][1] > card.rows[order[j]][1]) player.gain += 100
      }
    }
  }
  // Aggregate by mean position. Equal sums share a rank, e.g. 1, 1, 3, 4.
  card.ranks = voters.length ? totals.map(t => 1 + totals.filter(v => v < t).length) : []
}

export function pollView({ card }, seat, reveal) {
  const { prompt, category, rows, period, source, url, note, license, ranks } = card
  const poll = { items: rows.map(([name]) => name), period }
  if (reveal) poll.result = { percentages: rows.map(([, pct]) => pct), ranks, source, url, note, license }
  const view = { prompt, category, poll }
  if (seat.answer !== undefined) view.answer = seat.answer
  return view
}
