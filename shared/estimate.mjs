// The closest guess always wins. Anyone else near the answer still scores.
export function estimatePoints(distance, best, answer) {
  if (distance === best) return 1000
  if (distance <= answer * .1) return 500
  return distance <= answer * .25 ? 250 : 0
}

// Distances are in milliseconds.
export function timingPoints(distance, best) {
  if (distance === best) return 1000
  if (distance <= 250) return 500
  return distance <= 500 ? 250 : 0
}
