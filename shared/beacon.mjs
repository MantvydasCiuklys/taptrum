// Coordinates are tile centres. Ports sit one tile outside the board.
// Clockwise from east in screen coordinates. A rising mirror exchanges
// east/north and west/south. A falling mirror exchanges east/south and west/north.
const dx = [1, 0, -1, 0]
const dy = [0, 1, 0, -1]
export function traceBeacon(board, angles) {
  const { size, entry, exit, mirrors } = board
  const cells = new Map(mirrors.map(([x, y], i) => [y * size + x, i]))
  let [x, y] = entry
  let direction = x === -1 ? 0 : y === -1 ? 1 : x === size ? 2 : 3
  const points = [entry]
  const hits = []
  const seen = new Set()
  const finish = stop => ({ points, hits, stop, lit: stop === 'exit' })
  for (;;) {
    x += dx[direction]
    y += dy[direction]
    if (x < 0 || y < 0 || x >= size || y >= size) {
      points.push([x, y])
      return finish(x === exit[0] && y === exit[1] ? 'exit' : 'edge')
    }
    const mirror = cells.get(y * size + x)
    if (mirror === undefined) continue
    points.push([x, y])
    const state = mirror * 4 + direction
    if (seen.has(state)) return finish('loop')
    seen.add(state)
    hits.push(mirror)
    if (!angles[mirror]) return finish('empty')
    direction ^= angles[mirror] === 1 ? 3 : 1
  }
}
