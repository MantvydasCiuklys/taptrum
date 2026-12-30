import { randomInt, shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'
import { maxOffer, receiptBallot, receiptPoints, validOffer } from '../shared/receipt.mjs'

export function receiptDeal(room) {
  const [sale] = take(room, 1)
  const unit = sale.price >= 10_000_000 ? 1_000_000 : sale.price >= 10_000 ? 1000 : 1
  return { stage:'write', sale, unit }
}

// Keep four or five plausible alternatives for a small table. Mix round
// and precise figures, including familiar $99 and $100 retail endings.
function housePrices(amount, unit) {
  const fillers = []
  for (let i=0; i<18; i++) {
    const value = amount * (.4 + randomInt(171)/100)
    if (unit === 1 && amount >= 100 && i%3!==2) {
      const step = amount < 500 ? 25 : 50
      fillers.push(Math.round(value/step)*step - randomInt(2))
    } else {
      const step = value < 100 || i%2 ? 1 : value < 1000 ? 5 : 50
      fillers.push(Math.round(value/step)*step)
    }
  }
  // Guarantee enough distinct offers even at the edge of the range.
  const start = Math.max(1, Math.min(amount - 4, maxOffer - 8))
  return fillers.concat(Array.from({ length:9 }, (_, i) => start+i))
}

export function openReceipt({card,players}) {
  const amount = Math.round(card.sale.price / card.unit)
  const offers = players.filter(p => p.answer !== undefined).map(p => ({id:p.id, amount:p.answer}))
  card.ballot = shuffle(receiptBallot(offers, amount, housePrices(amount, card.unit)))
  card.correct = card.ballot.findIndex(line => line.amount === amount)
  card.stage = 'vote'
}

export function submitReceipt({card}, player, value) {
  if (card.stage === 'write') check(validOffer(value), 'Enter a whole number from 1 to 9,999.')
  else {
    check(Number.isInteger(value) && card.ballot[value], 'Choose a price.')
    check(!card.ballot[value].authors.includes(player.id) || value === card.correct, 'Choose another price.')
    check(!card.ballot[card.correct].authors.includes(player.id) || value === card.correct, 'Tap the price you named to claim the bonus.')
  }
  player.answer = value
}

export function scoreReceipt({card,players}) {
  for (const p of players) if (p.answer !== undefined) card.ballot[p.answer].voters.push(p.id)
  for (const p of players) p.gain = receiptPoints(card.ballot, card.correct, p.id)
}

export function receiptView({card, family}, seat, reveal) {
  const { stage, sale, ballot, unit, correct } = card
  const receipt = { label:sale.label, year:sale.year, unit }
  if (ballot) {
    receipt.amounts = ballot.map(line => line.amount)
    const mine = ballot.findIndex(line => line.authors.includes(seat.id))
    if (mine >= 0) Object.assign(receipt, { mine, exact:mine === correct })
    if (reveal) Object.assign(receipt, { ballot, correct, price:sale.price, note:sale.note, source:family ? undefined : sale.source })
  }
  return { stage, prompt:sale.item, receipt, answer:seat.answer }
}
