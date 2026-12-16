// Each impression uses three digits, in order: shape, clockwise quarter turns,
// ink. Both screens and the scorer read the same left-to-right strip.
export const forms = ['Peaks', 'Bloom', 'Orbit', 'Arch']
export const directions = ['Up', 'Right', 'Down', 'Left']
export const inks = [
  {name:'Coral', color:'#ff8298'},
  {name:'Gold', color:'#ffda60'},
  {name:'Aqua', color:'#54e5d3'},
]

/** @param {string} line */
export function stamps(line) {
  return line.match(/.{3}/g) ?? []
}

export function validPrint(pattern, line) {
  return typeof line === 'string' && line.length <= pattern.length &&
    /^(?:[0-3][0-3][0-2]){1,6}$/.test(line)
}

export function pressMatches(pattern, line) {
  const printed = stamps(line)
  return stamps(pattern).filter((stamp, i) => stamp === printed[i]).length
}

export function pressScore(pattern, line, points = 500) {
  if (!validPrint(pattern, line)) return 0
  const bonus = pattern === line ? Math.max(0, Math.min(500, points - 500)) : 0
  return 200 * pressMatches(pattern, line) + bonus
}
