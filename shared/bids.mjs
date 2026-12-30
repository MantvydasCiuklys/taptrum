export const budget = 10
export const bidLimit = size => Math.ceil(Math.min(12, Math.max(1, size)) / 4)

export function parseBid(value) {
  if (typeof value !== 'string' || !/^(?:10|[0-9])(?:,(?:10|[0-9])){2}$/.test(value)) return
  const coins = value.split(',').map(Number)
  return coins[0] + coins[1] + coins[2] <= budget ? coins : undefined
}
// Coins still in hand when time runs out are simply not spent.
export function validBid(value) {
  return !!parseBid(value)?.some(n => n > 0)
}

// One set of prizes per four players. Split just the prizes left at the
// cutoff. Higher bidders earn their full profit, even if others tie below.
export function sellLots(values, copies, answers) {
  const bids = Object.entries(answers).filter(([,v]) => validBid(v))
    .map(([id,value]) => ({id, coins:parseBid(value)}))
  const gains = Object.fromEntries(bids.map(bid => [bid.id, 0]))
  const sales = values.map((value, i) => {
    const offers = bids.map(({id,coins}) => ({ id, bid:coins[i] }))
      .filter(o => o.bid > 0).sort((a,b) => b.bid - a.bid)
    const winners = []
    let left = copies
    while (left && offers.length) {
      const bid = offers[0].bid
      const tied = offers.filter(o => o.bid === bid).length
      const sold = Math.min(left, tied)
      const profit = Math.max(0, value - bid) * 100
      const points = Math.round(profit * sold / tied)
      for (const {id} of offers.splice(0, tied)) {
        winners.push({id, bid, points, split:tied > sold})
        gains[id] += points
      }
      left -= sold
    }
    return { value, winners }
  })
  return { sales, gains }
}
