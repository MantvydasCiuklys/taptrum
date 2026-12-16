/** @param {string[]} orders */
export function unanimous(orders) {
  return orders.length >= 2 && orders.every(order => order === orders[0])
}

// A ballot lists item indexes from first to last. Each row in the
// histogram records how often one item finished in each position.
function histogram(orders) {
  const counts = Array.from({ length: 4 }, () => [0, 0, 0, 0])
  for (const order of orders) {
    for (let place = 0; place < 4; place++) counts[Number(order[place])][place]++
  }
  return counts
}

/** @param {string[]} initial */
export function rankFocus(initial) {
  if (!initial.length) return {}
  const positions = histogram(initial)
  // Every row has the same number of votes. Compare variance multiplied
  // by n² to keep ties exact, then use the first tied item on the board.
  const spread = positions.map(([, second, third, fourth]) => {
    const sum = second + 2 * third + 3 * fourth
    const squares = second + 4 * third + 9 * fourth
    return initial.length * squares - sum * sum
  })
  const focus = spread.indexOf(Math.max(...spread))
  return { focus, counts: positions[focus] }
}

function standings(orders) {
  const scores = histogram(orders).map(([first, second, third]) => 3 * first + 2 * second + third)
  // Competition ranks count strictly higher scores, e.g. 1, 1, 3, 4.
  return scores.map(score => 1 + scores.filter(other => other > score).length)
}

/**
 * Both arrays use the same voter order. A missing revision keeps the
 * original ballot, so the group size stays the same in both rankings.
 * @param {string[]} items
 * @param {string[]} initial
 * @param {(string|undefined)[]} [revisions]
 */
export function rankResult(items, initial, revisions = []) {
  const final = initial.map((order, i) => revisions[i] ?? order)
  const before = standings(initial)
  const after = standings(final)
  const rows = items.map((item, i) => ({ item, before: before[i], after: after[i] }))
  rows.sort((a, b) => a.after - b.after || a.before - b.before)
  const changed = final.filter((order, i) => order !== initial[i]).length
  return { rows, changed, ballots: initial.length, agreed: unanimous(final) }
}

/** @typedef {{item:string, before:number, after:number}} Ranking */
/** @typedef {{changed:number, ballots:number, agreed:number, best?:Ranking}} Recap */

/**
 * @param {Recap|undefined} previous
 * @param {ReturnType<typeof rankResult>} result
 * @returns {Recap}
 */
export function rankRecap(previous, result) {
  let best = previous?.best
  for (const row of result.rows) {
    if (row.before - row.after > (best ? best.before - best.after : 0)) best = row
  }
  return {
    changed: (previous?.changed ?? 0) + result.changed,
    ballots: (previous?.ballots ?? 0) + result.ballots,
    agreed: (previous?.agreed ?? 0) + Number(result.agreed),
    ...(best ? { best } : {}),
  }
}
