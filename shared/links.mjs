import { cleanText } from './input.mjs'

export const placePairs = ['01','02','03','12','13','23']
export const clueLimit = 28
export const clueKey = raw => raw.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim()

// Beaches and beachball give away the beach just as the plain word does.
const singular = text => text.replace(/(ch|sh|x|ss)es\b/g,'$1').replace(/([^s])s\b/g,'$1')
function givesPlace(tokens, place) {
  const [clue, name] = [singular(tokens), singular(clueKey(place))]
  return (' '+clue+' ').includes(' '+name+' ') || clue.replaceAll(' ','') === name.replaceAll(' ','') ||
    (name.length > 4 && !name.includes(' ') && clue.split(' ').some(word => word.startsWith(name)))
}

export function linkClue(raw, places) {
  const text = cleanText(raw, clueLimit)
  const tokens = clueKey(text)
  if (!tokens) return { error:'Use up to 28 characters with a word or number.' }
  if (places.some(place => givesPlace(tokens, place))) {
    return { error:'Leave the place names out of your clue.' }
  }
  return { text }
}

// A guess left open when time ran out is empty. The others still count.
export function linkGuess(value, count) {
  if (typeof value !== 'string' || !count) return
  const guesses = value.split(',')
  if (guesses.length === count && guesses.some(Boolean) &&
    guesses.every(pair => pair === '' || placePairs.includes(pair))) return guesses
}
