const width = 800
const height = 500

export function validBrush(stroke) {
  return typeof stroke?.color === 'string' && /^#[a-f0-9]{6}$/i.test(stroke.color) &&
    Number.isFinite(stroke.size) && stroke.size >= 1 && stroke.size <= 50
}

export function validPoints(points, limit) {
  return Array.isArray(points) && points.length > 0 && points.length <= limit &&
    points.every(pt => Array.isArray(pt) && pt.length === 2 &&
      Number.isFinite(pt[0]) && pt[0] >= 0 && pt[0] <= width &&
      Number.isFinite(pt[1]) && pt[1] >= 0 && pt[1] <= height)
}

// Relay can store 36 pictures at once. Pack integer canvas coordinates into
// one number in [0,400800] and store each picture as one string. This bounds
// the whole gallery below 700 KB and lets polls skip decoding other drawings.
const rows = height + 1

export function packSketch(strokes) {
  if (!Array.isArray(strokes) || !strokes.length || strokes.length > 200) return null
  let remaining = 2000
  const packed = []
  for (const stroke of strokes) {
    if (!validBrush(stroke) || !validPoints(stroke.points, remaining)) return null
    remaining -= stroke.points.length
    const points = stroke.points.map(([x, y]) => Math.round(x) * rows + Math.round(y))
    packed.push([stroke.color, Math.round(stroke.size), points])
  }
  return JSON.stringify(packed)
}

export function unpackSketch(packed) {
  return JSON.parse(packed).map(([color, size, points]) => ({
    color, size, points: points.map(value => [Math.floor(value / rows), value % rows]),
  }))
}
