export function cleanText(text, maxLength) {
  if (typeof text !== 'string' || text.length > 256) return ''
  const value = text.normalize('NFKC').replace(/[\p{Cc}\u200b\u202a-\u202e\u2066-\u2069]/gu, '')
    .trim().replace(/\s+/gu, ' ')
  return [...value].length <= maxLength ? value : ''
}

