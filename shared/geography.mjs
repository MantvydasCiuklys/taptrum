const decimal = /^-?(?:0|[1-9]\d{0,2})(?:\.\d{1,3})?$/
const radians = Math.PI / 180
const earthRadiusKm = 6371.0088

/**
 * A pin is longitude then latitude in degrees, e.g. "-73.986,40.75".
 * @param {unknown} value
 * @returns {[number, number] | undefined}
 */
export function positionOf(value) {
  if (typeof value !== 'string' || value.length > 16) return
  const parts = value.split(',')
  if (parts.length !== 2 || !parts.every(part => decimal.test(part))) return
  const [lng, lat] = parts.map(Number)
  if (lng < -180 || lng > 180 || lat < -65 || lat > 85) return
  return [lng, lat]
}

// Haversine handles the short route across the date line. Clamp rounding
// error at antipodes before taking the inverse sine.
export function distanceKm([lngA, latA], [lngB, latB]) {
  const x = Math.sin((lngB - lngA) * radians / 2)
  const y = Math.sin((latB - latA) * radians / 2)
  const h = y * y + Math.cos(latA * radians) * Math.cos(latB * radians) * x * x
  return Math.round(2 * earthRadiusKm * Math.asin(Math.sqrt(Math.min(1, h))))
}

// Each additional 2,000 km halves the score. Reserve a perfect score for
// the first 50 km even when rounding to whole points.
export function pointsForKm(km) {
  if (km <= 50) return 1000
  const points = 1000 * 2 ** ((50 - km) / 2000)
  return Math.max(1, Math.min(999, Math.round(points)))
}
