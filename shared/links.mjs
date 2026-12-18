import { cleanText } from './input.mjs'

export const placePairs = ['01','02','03','12','13','23']
export const clueLimit = 28
export const clueKey = raw => raw.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim()

export function linkClue(raw, places) {
  const text = cleanText(raw, clueLimit)
  const tokens = clueKey(text)
  if (!tokens) return { error:'Use up to 28 characters with a word or number.' }
  if (places.some(place => (' '+tokens+' ').includes(' '+clueKey(place)+' '))) {
    return { error:'Leave the place names out of your clue.' }
  }
  return { text }
}

export function linkGuess(value, count) {
  if (typeof value !== 'string' || !count || value.length !== 3 * count - 1) return
  const guesses = value.split(',')
  if (guesses.length === count && guesses.every(pair => placePairs.includes(pair))) return guesses
}
