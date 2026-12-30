// One hex cell per piece in tray order. A dot is a piece that has no
// square yet. Only a board cut short by the clock is sent with dots.
export const pictureCells = columns => '0123456789abcdef'.slice(0, columns * columns)
export function pictureValid(value, columns, drafting = false) {
  if (typeof value !== 'string' || value.length !== columns + 1) return false
  const cells = pictureCells(columns)
  const used = drafting ? value.replaceAll('.', '') : value
  return [...used].every(c => cells.includes(c)) && new Set(used).size === used.length
}

export function pictureHits(board, target) {
  return [...target].reduce((sum, cell, i) => sum + Number(board?.[i] === cell), 0)
}
