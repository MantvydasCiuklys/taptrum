function key(text) {
  return text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
    .replace(/[’‘]/g,"'").replace(/^[\s"'“”]+/u,'').replace(/^(?:a|an|the)\s+/u,'')
    .replace(/ø/g,'o').replace(/ł/g,'l').replace(/ß/g,'ss').replace(/œ/g,'oe').replace(/æ/g,'ae')
    .replace(/[^\p{L}\p{N}]/gu,'')
}

// A near miss gets a private hint only. Check insertions, substitutions,
// deletions and transposed neighbours without matching arbitrary fragments.
function almostName(value, name) {
  if (name.length < 5 || value.length < 4 || Math.abs(value.length - name.length) > 1) return false
  let i = 0
  while (i < value.length && value[i] === name[i]) i++
  if (value.length < name.length) return value.slice(i) === name.slice(i + 1)
  if (name.length < value.length) return value.slice(i + 1) === name.slice(i)
  return value.slice(i + 1) === name.slice(i + 1) ||
    (value[i] === name[i + 1] && name[i] === value[i + 1] && value.slice(i + 2) === name.slice(i + 2))
}

/** @param {{name:string,aliases?:string[]}} identity @param {string} guess */
export function matchIdentity({name, aliases = []}, guess) {
  const names = [name, ...aliases].map(key).filter(Boolean)
  const phrase = guess.trim().replace(/^(?:am i|i am|i['’]?m|is it|my name is|are we|we are)\s+/iu,'')
  const forms = [key(guess), key(phrase)]
  // Accept a family name written first when the player signals that
  // order with a comma. Keep middle initials meaningful for namesakes.
  const parts = phrase.split(',')
  if (parts.length === 2) forms.push(key(parts[1].trim() + ' ' + parts[0].trim()))
  const correct = forms.some(form => names.includes(form))
  const close = !correct && forms.some(form => names.some(option => almostName(form, option)))
  return { correct, close }
}
