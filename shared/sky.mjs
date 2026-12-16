/** @typedef {{number:number, symbol:number}} SkyCard */

/** @param {unknown} value */
export function validSkyOrder(value) {
  return typeof value === 'string' && /^[0-2]{3}$/.test(value) && new Set(value).size === 3
}

/**
 * Orders read left to right. Each digit selects one card in that hand.
 * @param {SkyCard[][]} hands
 * @param {(string|undefined)[]} [orders]
 * @returns {SkyCard[]}
 */
export function skyTops(hands, orders = []) {
  const tops = []
  hands.forEach((hand, player) => {
    const order = orders[player] ?? '012'
    for (let slot = 0; slot < 3; slot++) {
      const card = hand[Number(order[slot])]
      if (!tops[slot] || card.number > tops[slot].number) tops[slot] = card
    }
  })
  return tops
}

/**
 * @param {number[]} targets
 * @param {SkyCard[]} tops
 */
export function skyHits(targets, tops) {
  return targets.filter((symbol, slot) => symbol === tops[slot]?.symbol).length
}

/**
 * @param {string} solutionOrder
 * @param {number} slot
 */
export function skyClue(solutionOrder, slot) {
  return { index: Number(solutionOrder[slot]), slot }
}
