// A 101 × 101 grid fits in the numeric answer format used by the room.
// The origin is at bottom left, independent of screen size.
export function moodPin(x, y) {
  const clamp = n => Math.min(100, Math.max(0, Math.round(n)))
  return clamp(x) * 101 + clamp(y)
}

export function validPin(value) {
  return Number.isInteger(value) && value >= 0 && value <= 10200
}

export function pinPosition(value) {
  return {x:Math.floor(value / 101), y:value % 101}
}

export function pinDistance(a, b) {
  const p = pinPosition(a), q = pinPosition(b)
  return Math.hypot(p.x - q.x, p.y - q.y)
}

export function moodPoints(guess, target) {
  if (!validPin(target) || !validPin(guess)) return 0
  const d = pinDistance(guess, target)
  return d <= 6 ? 1000 : d <= 16 ? 750 : d <= 28 ? 500 : d <= 42 ? 250 : 0
}
