import { traceBeacon } from '../shared/beacon.mjs'
import { randomInt, shuffle } from './deal.mjs'
import { routes } from './decks/beacon.mjs'
import { check } from './validation.mjs'

// A route uses each horizontal and vertical lane once. Consequently, a wrong
// reflection leads off the board, never to a shortcut. Every mirror matters.
export function beaconLayout(route, mode) {
  const count = route.length - 2
  const size = count <= 6 ? 6 : count === 8 ? 7 : 8
  const path = [[-1, +route[0]]]
  for (let i = 1; i <= count; i++) {
    path.push(i % 2 ? [+route[i], +route[i - 1]] : [+route[i - 1], +route[i]])
  }
  path.push([route.at(-1) === 'R' ? size : -1, +route[count]])
  const points = path.map(([x, y]) => {
    if (mode & 4) x = size - 1 - x
    for (let i = mode & 3; i; i--) [x, y] = [size - 1 - y, x]
    return [x, y]
  })
  if (mode & 8) points.reverse()
  // Assign letters in reading order. An alphabetical route gives the puzzle away.
  const turns = points.slice(1, -1).map((cell, i) => {
    const [a, b] = points[i]
    const [c, d] = points[i + 2]
    return { cell, angle: (c - a) * (d - b) < 0 ? 1 : -1 }
  }).sort((a, b) => a.cell[1] - b.cell[1] || a.cell[0] - b.cell[0])
  const board = { size, entry: points[0], exit: points.at(-1), mirrors: turns.map(t => t.cell) }
  return { board, solution: turns.map(t => t.angle) }
}

function drawLayout(room, count) {
  // Alternate a clear route with one where beams cross. Keep the decks through
  // rematches, exhausting every geometry before trying a new transformation.
  const crossed = room.round % 2 === 0 ? 1 : 0
  const deck = routes[count][crossed]
  const history = room.beaconDraws ??= {}
  const state = history[count + crossed] ??= { order: [], mode: randomInt(16) }
  if (!state.order.length) {
    state.order = shuffle(deck.map((_, i) => i))
    state.mode = (state.mode + 1) % 16
  }
  const i = state.order.pop()
  return beaconLayout(deck[i], (state.mode + i) % 16)
}

const active = p => !p.resting && p.token !== null && !!(p.socket || p.connected)
export function beaconDeal(room) {
  const crew = shuffle(room.players.filter(active).map(p => p.id))
  const count = Math.min(12, 2 * Math.ceil(crew.length / 2) + 2)
  const { board, solution } = drawLayout(room, count)
  const owners = board.mirrors.map((_, i) => crew[i % crew.length])
  room.team ??= { hits: 0, total: 0, perfect: 0 }
  return { board, solution, owners, angles: Array(count).fill(0), changes: 0 }
}

// Redistribute only absent players' mirrors. Their work stays in place, and
// they get control back immediately on reconnect, including after a reload.
function operators({ players, card }) {
  const crew = players.filter(active).map(p => p.id)
  if (!crew.length) return card.owners
  const load = new Map(crew.map(id => [id, card.owners.filter(owner => owner === id).length]))
  return card.owners.map(id => {
    if (load.has(id)) return id
    const replacement = crew.reduce((a, b) => load.get(a) <= load.get(b) ? a : b)
    load.set(replacement, load.get(replacement) + 1)
    return replacement
  })
}

export function aimBeacon(room, player, { round, slot, angle, previous }) {
  check(room.game === 'beacon' && room.phase === 'play' && room.round === round && room.endAt > Date.now(),
    'This beacon has closed.')
  const { card } = room
  check(Number.isInteger(slot) && slot >= 0 && slot < card.angles.length && (angle === 1 || angle === -1),
    'Choose a mirror and an angle.')
  check(active(player) && operators(room)[slot] === player.id, 'That mirror belongs to a teammate.')
  check(card.angles[slot] === previous, 'That mirror has just moved.')
  if (previous === angle) return false
  if (previous) card.changes++
  card.angles[slot] = angle
  return traceBeacon(card.board, card.angles).lit
}

export function beaconScore(room) {
  const { card, team } = room
  const { lit, hits } = traceBeacon(card.board, card.angles)
  const aligned = lit ? hits.length : Math.max(0, hits.length - 1)
  const stars = lit ? (card.changes ? 2 : 3) : aligned * 2 >= card.angles.length ? 1 : 0
  card.report = { stars, aligned, solution: card.solution }
  team.hits += stars
  team.total += 3
  if (stars === 3) team.perfect++
}

export function beaconView(room) {
  const { board, angles, changes, report } = room.card
  return { prompt: '', team: room.team, beacon: { board, angles, owners: operators(room), changes, ...report } }
}
