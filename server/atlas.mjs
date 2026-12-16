import { distanceKm, pointsForKm, positionOf } from '../shared/geography.mjs'
import { check } from './validation.mjs'

export function atlasView(room, seat, reveal) {
  if (!room.card) return {}
  const { name, country, labels, coordinates, category } = room.card
  const place = { country, labels }
  if (reveal) place.coordinates = coordinates
  return { prompt: name, place, category }
}

export function atlasSubmit(room, player, value) {
  check(positionOf(value), 'Drop a pin on the map.')
}

export function atlasScore(room) {
  for (const player of room.players) {
    const pin = positionOf(player.answer)
    if (pin) player.gain = pointsForKm(distanceKm(pin, room.card.coordinates))
  }
}
