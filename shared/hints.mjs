export const clueCost = 100
export const unaidedBonus = 200

// Keep the last fifth of the original timer for solving with every clue.
// Extensions buy more time to think, never a delay in unlocking clues.
export function clueWaitMs(total, remaining, opened) {
  return Math.max(0, remaining - total * (4 - opened) / 5)
}

export function clueOffer(total, remaining, opened, accuracyOnly = false) {
  const wait = accuracyOnly ? 0 : Math.ceil(clueWaitMs(total, remaining, opened) / 1000)
  return { wait, cost: wait ? clueCost : 0 }
}

export function clueScore(opened, spent, accuracyOnly = false) {
  return accuracyOnly ? 0 : opened ? -spent : unaidedBonus
}
