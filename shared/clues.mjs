export function phraseKey(value) {
  return value.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Default_Ignorable_Code_Point}]/gu, '')
    .replace(/^[^\p{L}\p{N}]*(?:a|an|the)[^\p{L}\p{N}]+(?=[\p{L}\p{N}])/u, '')
    .replace(/[^\p{L}\p{N}]/gu, '')
}

// Boat and boats are the same idea. Accents, case and hyphens don't count.
// Berry and cookie both end in y here, to match berries and cookies.
export function clueKey(text) {
  const key = phraseKey(text)
  const plural = key.length > 3 && /[^s]s$/.test(key)
  const one = !plural ? key : key.slice(0, /(?:x|z|ch|sh|ss)es$/.test(key) ? -2 : -1)
  return one.replace(/ie$/, 'y')
}
