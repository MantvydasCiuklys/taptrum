import { cleanText } from './input.mjs'

// Keep the live preview, practice and server in agreement. A punctuation
// change alone doesn't make a new detail someone could spot by ear.
const plain = text => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

export function editText(input, original) {
  const text = cleanText(input, 36)
  return plain(text) && plain(text) !== plain(original) ? text : ''
}
