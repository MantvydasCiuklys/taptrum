import { skyClue, skyHits, skyTops, validSkyOrder } from '../shared/sky.mjs'
import { randomInt, shuffle } from './deal.mjs'
import { check } from './validation.mjs'

const slots = [0, 1, 2]
const patterns = slots.flatMap(a => slots.flatMap(b => slots.map(c => [a, b, c])))
  .filter(row => new Set(row).size > 1)
const pick = options => options[randomInt(options.length)]
const symbolSet = row => [...row].sort().join('')

function nextTargets(room) {
  // Start with one of each symbol, then alternate with a repeated symbol.
  // The six permutations and eighteen pairs have independent cycles. A
  // rematch in this room continues both without repeating the last layout.
  const kinds = room.round % 2 ? 3 : 2
  const history = room.skyHistory ??= {}
  const used = history[kinds] ??= []
  const pool = patterns.filter(row => new Set(row).size === kinds)
  const fresh = pool.filter(row => !used.includes(row.join('')))
  const targets = pick(fresh.length ? fresh : pool.filter(row => row.join('') !== used.at(-1)))
  if (!fresh.length) used.length = 0
  used.push(targets.join(''))
  return targets
}

export function skyDeal(room) {
  // An absent player's fixed hand could make a fresh puzzle unsolvable.
  // Preserve the dealt hands through reconnects until the next round.
  const players = room.players.filter(p => p.token !== null && (p.socket || p.connected))
  const max = players.length * 3
  const targets = nextTargets(room)
  const numbers = shuffle(Array.from({ length: max }, (_, i) => i + 1))
  const rows = players.map((_, i) => numbers.slice(3 * i, 3 * i + 3))
  const highest = slots.map(slot => Math.max(...rows.map(row => row[slot])))
  const seats = {}

  // Deal in solution order first. The largest number in each column
  // must carry its target symbol. Only losing cards are free to vary.
  // The target itself is always a valid pattern, even for a hand that
  // wins every column. Prefer hands that can't just match all symbols.
  rows.forEach((row, i) => {
    const valid = patterns.filter(pattern =>
      pattern.every((symbol, slot) => row[slot] < highest[slot] || symbol === targets[slot]))
    const mixed = valid.filter(pattern => symbolSet(pattern) !== symbolSet(targets))
    const symbols = pick(mixed.length ? mixed : valid)
    const solved = row.map((number, slot) => ({ number, symbol: symbols[slot] }))
    const hand = shuffle(solved)
    const order = solved.map(card => hand.indexOf(card)).join('')
    seats[players[i].id] = { hand, order }
  })
  room.team ??= { hits: 0, total: 0, perfect: 0 }
  return { stage: 'align', targets, max, seats }
}

export function skySubmit({ card }, player, value) {
  check(player.token !== null && Object.hasOwn(card.seats, player.id), 'Join a hand to play.')
  check(validSkyOrder(value), 'Place each of your three cards once.')
}

function hint({ hand, order, previous }) {
  // Guide the strongest misplaced card, or confirm the strongest card
  // when the player independently found this exact solution.
  const byStrength = [...slots].sort((a, b) => hand[order[b]].number - hand[order[a]].number)
  const slot = byStrength.find(i => previous[i] !== order[i]) ?? byStrength[0]
  return skyClue(order, slot)
}

export function retrySky(room) {
  const { card, players } = room
  // Every dealt hand stays in the puzzle for both attempts. A sleeping
  // phone plays its display order first, then keeps its first placement.
  const byId = new Map(players.map(player => [player.id, player]))
  const seats = Object.values(card.seats)
  const orders = Object.keys(card.seats).map(id => {
    const player = byId.get(id)
    // A guest who leaves cannot adjust their strongest card. Fit that
    // hand into the original solution so it can't block a perfect retry.
    if (!player || player.token === null) return card.seats[id].order
    return player.answer ?? card.seats[id].previous ?? '012'
  })
  const tops = skyTops(seats.map(seat => seat.hand), orders)
  if (card.stage === 'retry' || skyHits(card.targets, tops) === 3) {
    card.tops = tops
    return false
  }
  card.stage = 'retry'
  card.first = tops
  seats.forEach((seat, i) => { seat.previous = orders[i] })
  for (const player of players) player.answer = undefined
  room.extensions = 0
  return true
}

export function skyScore({ card, team }) {
  const hits = skyHits(card.targets, card.tops)
  team.hits += hits
  team.total += 3
  if (hits === 3) team.perfect++
  else {
    const seats = Object.values(card.seats)
    card.solution = skyTops(seats.map(seat => seat.hand), seats.map(seat => seat.order))
  }
}

export function skyView({ card, team }, player, reveal) {
  const { stage, targets, max } = card
  const mine = card.seats[player.id]
  const sky = { targets, max }
  const view = { prompt: '', stage, team, sky }
  if (mine) sky.hand = mine.hand
  if (player.answer !== undefined) view.answer = player.answer
  if (stage === 'retry') {
    sky.first = card.first
    if (mine) {
      sky.previous = mine.previous
      if (!reveal) sky.clue = hint(mine)
    }
  }
  if (reveal) {
    sky.tops = card.tops
    if (card.solution) {
      sky.solution = card.solution
      if (mine) sky.order = mine.order
    }
  }
  return view
}
