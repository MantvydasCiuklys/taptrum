export const guestCardLimit = 3
const lengths = { draw: 32, mime: 54, flip: 30 }
export const guestLength = game => Object.hasOwn(lengths, game) ? lengths[game] : 0

// Treat spaces, punctuation and accents like the drawing guess checker.
export function promptKey(word) {
  return word.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
    .replace(/^(?:a|an|the) /, '').replace(/[^\p{L}\p{N}]/gu, '')
}
