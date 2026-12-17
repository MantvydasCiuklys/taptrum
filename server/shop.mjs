import { shopBonus, shopValue } from '../shared/shop.mjs'
import { randomInt, shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'

function openingTrays(room, count) {
  const items = shuffle(take(room, 4 * count))
  const trays = Array.from({ length: count }, (_, i) => items.slice(4 * i, 4 * i + 4))
  // Break up single-section trays without changing the deal. The donor
  // keeps at least one item different from the one it receives.
  for (const tray of trays) {
    const other = item => item.pack !== tray[0].pack
    if (tray.some(other)) continue
    const donor = trays.find(row => row.filter(other).length >= 2)
    if (!donor) continue
    const i = donor.findIndex(other)
    const swap = donor[i]
    donor[i] = tray[0]
    tray[0] = swap
  }
  return trays.map(tray => {
    // Each opening tray is worth 12 before collection bonuses.
    const low = 1 + randomInt(2)
    const middle = 2 + randomInt(2)
    const prices = shuffle([low, middle, 6 - middle, 6 - low])
    return tray.map(({ id }, i) => ({ item: id, price: prices[i] }))
  })
}

export function shopDeal(room) {
  if (room.round === 1) room.order = shuffle(room.players.map(p => p.id))
  const guests = room.players.filter(p => p.token !== null)
  const active = guests.filter(p => p.socket || p.connected)
  // A short disconnect in a two-person game shouldn't end the draft.
  const ids = new Set((active.length >= 2 ? active : guests).map(p => p.id))
  const traders = room.order.filter(id => ids.has(id))
  if (room.round % 2 === 0) traders.reverse()
  const trays = openingTrays(room, traders.length)
  const seats = Object.fromEntries(traders.map((id, i) => [id, { tray: trays[i], stock: [], auto: [] }]))
  return { traders, seats, pick: 1 }
}

export function shopSubmit({ card }, player, value) {
  const mine = card.seats[player.id]
  check(player.token !== null && mine, 'Join the next round to pick an item.')
  check(Number.isInteger(value) && value >= 0 && value < mine.tray.length, 'Choose an item from your tray.')
}

function bestPick({ stock, tray }) {
  const totals = tray.map(item => shopValue([...stock, item]))
  return totals.indexOf(Math.max(...totals))
}

export function nextShopPick(room) {
  const { traders, seats, pick } = room.card
  const answers = new Map(room.players.map(p => [p.id, p.answer]))
  const next = {}
  // Resolve every pick against the original trays, including anyone who
  // left. Only when all choices are fixed may the remaining items move.
  const leftovers = traders.map(id => {
    const seat = seats[id]
    const answer = answers.get(id)
    const index = answer ?? bestPick(seat)
    next[id] = {
      auto: answer === undefined ? [...seat.auto, pick] : seat.auto,
      stock: [...seat.stock, seat.tray[index]],
    }
    return seat.tray.filter((_, i) => i !== index)
  })
  room.card.seats = next
  for (const player of room.players) player.answer = undefined
  room.extensions = 0
  if (pick === 3) return false
  leftovers.forEach((tray, i) => {
    const recipient = traders[(i + 1) % traders.length]
    next[recipient].tray = tray
  })
  room.card.pick++
  return true
}

export function shopScore({ players, card }) {
  // Keep automatic picks in a played round. A completely unattended
  // draft shouldn't change the standings.
  if (Object.values(card.seats).every(seat => seat.auto.length === seat.stock.length)) return
  for (const player of players) {
    const mine = card.seats[player.id]
    if (mine) player.gain = shopValue(mine.stock)
  }
}

export function shopView({ card }, player, reveal) {
  const { traders, seats, pick } = card
  const shop = { traders, pick }
  const view = { prompt: '', shop }
  const mine = seats[player.id]
  if (mine) {
    shop.auto = mine.auto
    shop.stock = mine.stock
    if (!reveal) {
      shop.tray = mine.tray
      if (player.answer !== undefined) view.answer = player.answer
    }
  }
  if (reveal) shop.shops = traders.map(id => {
    const { stock } = seats[id]
    return { id, stock, bonus: shopBonus(stock) }
  })
  return view
}
