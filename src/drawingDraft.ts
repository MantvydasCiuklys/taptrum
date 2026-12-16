import type { Stroke } from './protocol'

export const MAX_STROKES = 200
const MAX_POINTS = 2000
const storageKey = 'taptrum-relay-draft'

type Bend = { line: number; start: number; end: number; pivot: number; error: number }

// Douglas–Peucker with a shared point budget across the whole picture.
// Always keep the endpoints and dots, then add the most visible bends first.
export function snapshot(lines: Stroke[]): Stroke[] {
  const queue: Bend[] = []
  let count = 0

  function rank(line: number, start: number, end: number) {
    if (end <= start + 1) return
    const points = lines[line].points
    const [x, y] = points[start]
    const dx = points[end][0] - x
    const dy = points[end][1] - y
    const lengthSq = dx * dx + dy * dy
    let pivot = -1
    let error = .75 ** 2 // Ignore subpixel wobble on the 800 × 500 board.
    for (let i = start + 1; i < end; i++) {
      const px = points[i][0] - x
      const py = points[i][1] - y
      const t = lengthSq ? Math.max(0, Math.min(1, (px * dx + py * dy) / lengthSq)) : 0
      const distanceSq = (px - t * dx) ** 2 + (py - t * dy) ** 2
      if (distanceSq > error) {
        error = distanceSq
        pivot = i
      }
    }
    if (pivot === -1) return
    let lo = 0
    let hi = queue.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (queue[mid].error < error) lo = mid + 1
      else hi = mid
    }
    queue.splice(lo, 0, { line, start, end, pivot, error })
  }

  const keep = lines.map(({ points }, line) => {
    const flags = new Uint8Array(points.length)
    const end = points.length - 1
    flags[0] = flags[end] = 1
    count += Math.min(2, points.length)
    rank(line, 0, end)
    return flags
  })
  while (count < MAX_POINTS && queue.length) {
    const { line, start, end, pivot } = queue.pop()!
    keep[line][pivot] = 1
    count++
    rank(line, start, pivot)
    rank(line, pivot, end)
  }
  return lines.map((stroke, line) => ({
    ...stroke, points: stroke.points.filter((_, i) => keep[line][i]),
  }))
}

function valid(lines: Stroke[]) {
  let total = 0
  return Array.isArray(lines) && lines.length <= MAX_STROKES && lines.every(stroke => {
    if (!stroke || !Array.isArray(stroke.points) || !stroke.points.length) return false
    total += stroke.points.length
    return total <= MAX_POINTS && /^#[a-f0-9]{6}$/i.test(stroke.color) &&
      Number.isFinite(stroke.size) && stroke.size >= 1 && stroke.size <= 50 &&
      stroke.points.every(p => Array.isArray(p) && p.length === 2 &&
        Number.isInteger(p[0]) && p[0] >= 0 && p[0] <= 800 &&
        Number.isInteger(p[1]) && p[1] >= 0 && p[1] <= 500)
  })
}

// One slot per tab. Moving to a different turn retires the previous draft.
export function readDraft(draftKey: string): Stroke[] {
  if (draftKey.startsWith('DEMO.you.')) return []
  try {
    const saved = sessionStorage.getItem(storageKey)
    if (saved) {
      const draft = JSON.parse(saved)
      if (draft?.draftKey === draftKey && valid(draft.strokes)) return draft.strokes
      sessionStorage.removeItem(storageKey)
    }
  } catch { /* An empty board also works with storage blocked. */ }
  return []
}

export function saveDraft(draftKey: string, strokes: Stroke[]) {
  if (draftKey.startsWith('DEMO.you.')) return
  try {
    if (strokes.length) sessionStorage.setItem(storageKey, JSON.stringify({ draftKey, strokes }))
    else sessionStorage.removeItem(storageKey)
  } catch { /* Keep drawing in memory if the browser blocks storage. */ }
}
