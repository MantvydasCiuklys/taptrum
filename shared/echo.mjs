import { clueKey, phraseKey } from './clues.mjs'
import { cleanText } from './input.mjs'

export const clueLimit = 20

// Ice gives away iceberg, but a sea isn't part of a seal. Short words turn
// up by chance inside longer ones, like the owl in bowl.
function givesAway(text, word) {
  const [clue, name] = [phraseKey(text), phraseKey(word)]
  if (clueKey(text) === clueKey(word)) return true
  if (name.length > 3 ? clue.includes(name) : clue.startsWith(name)) return true
  if (clue.length > 3) return name.includes(clue)
  return clue.length === 3 && name.length > 5 && (name.startsWith(clue) || name.endsWith(clue))
}

export function echoClue(value, word) {
  const text = cleanText(value, clueLimit)
  if (!phraseKey(text) || /\s/.test(text)) return { text:'', error:`Write one word of up to ${clueLimit} characters.` }
  if (givesAway(text, word)) return { text:'', error:'That’s part of the word. Try another clue.' }
  return { text }
}
