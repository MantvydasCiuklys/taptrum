const plain = { ł: 'l', ø: 'o', đ: 'd', ð: 'd', ı: 'i', ß: 'ss', æ: 'ae', œ: 'oe', þ: 'th' }
export function identityKey(text) {
  return text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
    .replace(/[’‘]/g,"'").replace(/^[\s"'“”]+/u,'').replace(/^(?:a|an|the)\s+/u,'')
    .replace(/[łøđðıßæœþ]/gu, letter => plain[letter])
    .replace(/[^\p{L}\p{N}]/gu,'')
}

// Find near misses by checking insertions, substitutions,
// deletions and transposed neighbours without matching arbitrary fragments.
export function almostName(value, name) {
  if (name.length < 5 || value.length < 4 || Math.abs(value.length - name.length) > 1) return false
  let i = 0
  while (i < value.length && value[i] === name[i]) i++
  if (value.length < name.length) return value.slice(i) === name.slice(i + 1)
  if (name.length < value.length) return value.slice(i + 1) === name.slice(i)
  return value.slice(i + 1) === name.slice(i + 1) ||
    (value[i] === name[i + 1] && name[i] === value[i + 1] && value.slice(i + 2) === name.slice(i + 2))
}

// These would pass as a slip, but they are words of their own.
const lookalikes = ['desert', 'dessert', 'diner', 'dinner']
const squeezed = text => text.replace(/(.)\1+/gu, '$1')

// Swapped neighbours and a letter doubled by mistake still count in a long
// word. Any other slip could be a different word, like planet and plane.
export function slipped(value, name) {
  if (name.length < 6 || value[0] !== name[0] || lookalikes.includes(value) || !almostName(value, name)) return false
  return value.length === name.length ? [...value].sort().join('') === [...name].sort().join('') :
    squeezed(value) === squeezed(name)
}

export function identityForms(guess) {
  const phrase = guess.trim().replace(/^(?:am i|i am|i['’]?m|is it|my name is|are we|we are)\s+/iu,'')
  const forms = [identityKey(guess), identityKey(phrase)]
  // Accept a family name written first when the player signals that
  // order with a comma. Keep middle initials meaningful for namesakes.
  const parts = phrase.split(',')
  if (parts.length === 2) forms.push(identityKey(parts[1].trim() + ' ' + parts[0].trim()))
  return [...new Set(forms.filter(Boolean))]
}

/** @param {{name:string,aliases?:string[]}} identity @param {string} guess */
export function matchIdentity({name, aliases = []}, guess) {
  const names = [name, ...aliases].map(identityKey).filter(Boolean)
  const forms = identityForms(guess)
  const correct = forms.some(form => names.some(option => form === option || slipped(form, option)))
  const close = !correct && forms.some(form => names.some(option => almostName(form, option)))
  return { correct, close }
}
