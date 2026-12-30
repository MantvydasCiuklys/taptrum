import { randomInt, shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'
import { availableBids, maxValue, minValue, salePoints } from '../shared/live-auction.mjs'

// Convert a real sale into bidding steps. Vary the size of the step
// so the opening bid alone is a poor guide to the price. Never round
// a historical result up or down to a whole step when scoring.
const increments = [50000,100000,200000,250000,500000,1000000,2000000,2500000,5000000,10000000,20000000,25000000]
function stepSize(actual) {
  const options = increments.filter(n => n*minValue <= actual && n*maxValue >= actual)
  return options[randomInt(options.length)]
}

export function auctionDeal(room) {
  const [lot] = take(room, 1)
  const unit = lot.actual ? stepSize(lot.actual) : undefined
  const value = unit ? lot.actual/unit : minValue + randomInt(maxValue - minValue + 1)
  // Each tip is true, but covers at least seven possible resale values.
  // Vary the offsets across the table to give players different information.
  const ranges = []
  for (let low = minValue; low <= value; low++) {
    for (let high = Math.max(Math.ceil(value), low+6); high <= Math.min(maxValue,low+12); high++) ranges.push([low,high])
  }
  const clues = shuffle(ranges)
  const seats = room.players.filter(p => p.token !== null)
  const tips = Object.fromEntries(seats.map((p,i) => [p.id,clues[i%clues.length]]))
  return { lot, unit, value, tips, price:0, bids:[], passed:[] }
}

export function canBid({card}, player) {
  return player.token !== null && player.id !== card.buyer && !card.passed.includes(player.id)
}

export function submitAuction(room, player, bid) {
  const { card } = room
  check(canBid(room, player), 'Wait for another bid or the next lot.')
  if (bid === 0) {
    card.passed.push(player.id)
    return
  }
  check(availableBids(card.price).includes(bid), 'Choose one of the current bids.')
  card.price = bid
  card.buyer = player.id
  card.bids.push({ id:player.id, price:bid })
}

export function sold(room) {
  if (room.card.price === maxValue-1) return true
  return !room.players.some(p => canBid(room,p) && (p.connected || p.socket || p.answerGrace))
}

export function scoreAuction({card,players}) {
  for (const p of players) p.gain = salePoints(p.id,card.price,card.buyer,card.value)
}

export function auctionView({card,family}, seat, reveal) {
  const { price, buyer, bids, passed, tips, value, lot, unit } = card
  const sale = { price, buyer, bids:bids.slice(-4).reverse(), passed, unit, year:lot.year }
  const mine = bids.findLast(bid => bid.id === seat.id)
  if (mine) sale.myBid = mine.price
  if (reveal) Object.assign(sale, { value, item:lot.item, source:family ? undefined : lot.source })
  else if (tips[seat.id]) sale.tip = tips[seat.id]
  return { prompt:lot.box ?? lot.item, sale }
}
