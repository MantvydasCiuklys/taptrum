// The same bounded codec works in a browser, a Worker and Node. A run of
// adjacent equal counters takes one varint, with an extra value for counts
// above two. A new host generally sends only a few bytes per played card.
export const quizCapacity = 65_536

export function encodeDraws(draws) {
  let binary = ''
  function write(value) {
    while (value >= 128) {
      binary += String.fromCharCode((value & 127) | 128)
      value >>>= 7
    }
    binary += String.fromCharCode(value)
  }
  for (let i = 0; i < draws.length;) {
    const n = Math.min(1_000_000, Math.max(0, draws[i] | 0))
    let end = i + 1
    while (end < draws.length && (draws[end] || 0) === n) end++
    write(4 * (end - i - 1) + Math.min(n, 3))
    if (n >= 3) write(n - 3)
    i = end
  }
  return btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}

export function decodeDraws(packed, max = quizCapacity) {
  if (typeof packed !== 'string' || packed.length > 100_000 || /[^A-Za-z0-9_-]/.test(packed)) return
  let binary
  try { binary = atob(packed.replaceAll('-','+').replaceAll('_','/')) } catch { return }
  let cursor = 0
  function read() {
    let n = 0
    for (let shift = 0; shift <= 14 && cursor < binary.length; shift += 7) {
      const b = binary.charCodeAt(cursor++)
      n |= (b & 127) << shift
      if (b < 128) return n
    }
    return NaN
  }
  const draws = []
  while (cursor < binary.length) {
    const run = read()
    const end = draws.length + Math.floor(run / 4) + 1
    const n = run % 4 === 3 ? 3 + read() : run % 4
    if (!Number.isInteger(n) || n > 1_000_000 || end > max) return
    while (draws.length < end) draws.push(n)
  }
  return draws
}

const cache = new WeakMap()
export function packDeck(deck) {
  if (!deck || !Array.isArray(deck.draws) || deck.draws.length < 1001) return deck
  // Each deal replaces the history object. Reuse its wire representation
  // across votes, reconnects and timer updates in the same round.
  if (!cache.has(deck)) cache.set(deck, {draws:[], recent:deck.recent, packed:encodeDraws(deck.draws)})
  return cache.get(deck)
}
