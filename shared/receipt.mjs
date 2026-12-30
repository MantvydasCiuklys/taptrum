export const maxOffer = 9999
export const validOffer = value => Number.isInteger(value) && value > 0 && value <= maxOffer

// Store whole units (dollars, thousands or millions) for every offer.
// Equal bluffs share the credit. Naming the real price is a separate win.
export function receiptBallot(offers, truePrice, fillers) {
  /** @type {Map<number, string[]>} */
  const authors = new Map([[truePrice, []]])
  for (const { id, amount } of offers) {
    if (!authors.has(amount)) authors.set(amount, [])
    authors.get(amount).push(id)
  }
  for (const value of fillers) {
    if (authors.size >= 6) break
    if (!authors.has(value) && validOffer(value)) authors.set(value, [])
  }
  return [...authors].map(([amount, ids]) => ({ amount, authors:ids, voters:[] }))
}

export function receiptPoints(ballot, correct, id) {
  const hit = ballot[correct]
  const bluff = ballot.find(line => line.authors.includes(id))
  const earned = bluff === hit ? 500 : (bluff?.voters.length ?? 0) * 250
  return earned + (hit.voters.includes(id) ? 500 : 0)
}
