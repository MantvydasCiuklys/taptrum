export function clueHash(value) {
  let h = 0
  for (const char of value) h = Math.imul(h, 31) + char.charCodeAt(0)
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
  return (h ^ (h >>> 16)) >>> 0
}

// Give each speaker a turn opening before anyone opens twice, keeping
// the rest of the shuffled circle intact on every phone and shared screen.
/** @param {string[]} ids @param {string} instance @param {number} round */
export function clueOrder(ids, instance, round) {
  if (ids.length < 2) return ids
  const stable = ids.slice().sort()
  const first = stable[(clueHash('first-' + instance) + round - 1) % ids.length]
  const index = ids.indexOf(first)
  return [...ids.slice(index), ...ids.slice(0, index)]
}
