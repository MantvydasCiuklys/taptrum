import { cleanText } from './input.mjs'

export const wordLimit = 22
export const circuits = 3

export function storyEntry(raw) {
  const value = cleanText(raw, wordLimit)
  return /^[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:[’'-][\p{L}\p{M}\p{N}]+)*[.,!?…]?$/u.test(value) ? value : ''
}

export function bare(text) {
  return text.toLowerCase().replace(/[.,!?…]$/,'')
}

export function storyResult(words, targets, hands, votes) {
  const report = []
  /** @type {Record<string,number>} */
  const gains = {}
  for (const [author, target] of Object.entries(targets)) {
    const played = words.some(w => w.id === author && bare(w.text) === target)
    const readers = []
    for (const [id, hand] of Object.entries(hands)) {
      if (hand.author !== author || votes[id] === undefined) continue
      const pick = hand.choices[votes[id]] ?? null
      const hit = pick === (played ? target : null)
      if (hit) gains[id] = (gains[id] ?? 0) + 300
      readers.push({id,pick,hit})
    }
    const hidden = played && readers.length>0 && !readers.some(reader => reader.hit)
    if (played) gains[author] = (gains[author] ?? 0) + 400 + (hidden ? 300 : 0)
    report.push({author,target,played,readers,hidden})
  }
  return { report, gains }
}
