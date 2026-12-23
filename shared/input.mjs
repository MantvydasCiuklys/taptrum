// NFKC folds look-alikes such as full-width letters. It also turns the Korean
// letters people type on their own (ㅋㅋㅋ for laughing) into pieces of
// syllables that fonts can't draw, so leave those as they are.
const fold = text => text.replace(/[^\u3131-\u318e]+/gu, part => part.normalize('NFKC'))

export function cleanText(text, maxLength) {
  if (typeof text !== 'string' || text.length > 256) return ''
  const value = fold(text).replace(/[\p{Cc}\u200b\u202a-\u202e\u2066-\u2069]/gu, '')
    .trim().replace(/\s+/gu, ' ')
  return [...value].length <= maxLength ? value : ''
}

