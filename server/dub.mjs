import { check } from './validation.mjs'
import { randomInt, take } from './deal.mjs'
import { packSketch, unpackSketch } from './strokes.mjs'

// A cameo is a separate, one-use invitation from the artist. Permission
// to download a Sketch It poster never doubles as permission for a cameo.
export function setCameo(room, player, allow) {
  check(typeof allow === 'boolean' && room.game === 'draw' && room.phase === 'reveal' &&
    room.drawer === player.id && player.token !== null, 'Only the artist can share this sketch at reveal.')
  const earlier = (room.cameos ?? []).filter(entry => entry.artist !== player.id)
  if (allow) {
    // Limit the data that needs to be sent with a scene, even for long
    // continuous lines. Keep each stroke's endpoints.
    const strokes = room.strokes.slice(-200)
    const stride = Math.max(1, Math.ceil(room.pointCount / 1500))
    const packed = packSketch(strokes.map(s => ({
      ...s, points: s.points.filter((_,i) => i % stride === 0 || i === s.points.length - 1),
    })))
    check(packed, 'Draw something first.')
    earlier.push({ artist: player.id, packed })
  }
  room.cameos = earlier.slice(-3)
  room.cameoOK = allow
}

export function dubDeal(room) {
  // Save the surprise until the group knows how a normal scene works.
  const slot = room.lengths?.dub === 1 ? 1 : 2
  if (room.round === slot && room.cameos?.length) {
    const {packed} = room.cameos.shift()
    return {
      stage: 'write', prompt: 'The royal museum has just unveiled this masterpiece.',
      dub: { set: 'palace', role: 'monarch', entrance: 'drop', prop: 'boot', drawing: unpackSketch(packed) },
    }
  }
  return { ...take(room, 1)[0], stage: 'write' }
}

export function setEffect(card, player, effect = 0) {
  check(Number.isInteger(effect) && effect >= 0 && effect <= 5, 'Choose an available sound.')
  card.sounds ??= {}
  card.sounds[player.id] = effect
}

export function dubBallot(card, entries) {
  // The text order is already random. A non-zero rotation hands every
  // submitted sound to someone else without revealing the pairing.
  const sounds = entries.map(({author}) => card.sounds[author])
  const shift = entries.length > 1 ? 1 + randomInt(entries.length - 1) : 0
  const effects = sounds.slice(shift).concat(sounds.slice(0, shift))
  // Only the submitter sees their own pairing, and only at reveal.
  if (shift) card.cueTargets = Object.fromEntries(entries.flatMap(({author}, i) =>
    sounds[i] ? [[author, (i + entries.length - shift) % entries.length]] : []))
  card.dub = { ...card.dub, startedAt: Date.now(), effects }
  delete card.sounds
}
