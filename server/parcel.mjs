import { randomInt, shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'

const shifts = ['dispatch', 'collect', 'deliver', 'accuse']

// Give players who have only sorted parcels a better chance at a special
// role. A recent rogue can still draw it again, so nobody has a sure alibi.
function drawRole(pool, recent, role) {
  if (pool.length < 2) return pool.pop()
  const weights = pool.map(id => {
    const last = recent.findIndex(r => r.inspector === id || r.rogues.includes(id))
    const wait = last < 0 ? recent.length : last
    const repeat = role === 'rogue' ? recent[0]?.rogues.includes(id) : recent[0]?.inspector === id
    return repeat ? 1 : 2 + wait * (wait + 2)
  })
  let draw = randomInt(weights.reduce((sum, weight) => sum + weight, 0))
  const index = weights.findIndex(weight => (draw -= weight) < 0)
  return pool.splice(index, 1)[0]
}

export function parcelDeal(room) {
  const crew = room.players.filter(p => p.token !== null && (p.socket || p.connected)).map(p => p.id)
  const count = crew.length >= 8 ? 2 : 1
  const pool = [...crew]
  const recent = room.parcelRoles ?? []
  const rogues = Array.from({length:count}, () => drawRole(pool, recent, 'rogue'))
  const inspector = drawRole(pool, recent, 'inspector')
  room.parcelRoles = [{ rogues, inspector }, ...recent.slice(0,7)]
  const perks = shuffle(['witnesses','headcount','lookout'])
  return { stage: shifts[0], crew, rogues, inspector, items: take(room, 3), reports: [],
    perks, rotation: 1 + randomInt(2) }
}

export function parcelSubmit({ card }, player, value) {
  check(player.token !== null && card.crew.includes(player.id), 'Join the next case to play.')
  if (card.stage === 'accuse') {
    check(value !== player.id && card.crew.includes(value), 'Vote for another member of the crew.')
  } else check(Number.isInteger(value) && value >= 0 && value < 3, 'Pick one of the three routes.')
}

export function nextShift(room) {
  const { card, players } = room
  if (card.stage === 'accuse') return false
  const index = card.reports.length
  const rogue = card.rogues[index % card.rogues.length]
  const lanes = {}
  const auto = []
  for (const p of players) {
    if (!card.crew.includes(p.id)) continue
    // A missing tap should not expose a role. Every assigned player
    // gets a route, even during a reload or an early close by the host.
    if (p.answer === undefined) auto.push(p.id)
    lanes[p.id] = p.answer ?? randomInt(3)
    p.answer = undefined
  }
  const seen = {}
  const extras = {}
  for (const id of card.crew) {
    const perk = card.perks?.[lanes[id]]
    const peers = card.crew.filter(other => other !== id && lanes[other] === lanes[id])
    // Freeze every sighting at the shift boundary. Refreshing a phone
    // cannot reveal another name, even after the perks rotate.
    seen[id] = id === card.inspector ? peers : shuffle(peers).slice(0, perk === 'witnesses' ? 2 : 1)
    if (perk === 'headcount') extras[id] = { count:peers.length + 1 }
    if (perk === 'lookout') {
      const away = card.crew.filter(other => lanes[other] !== lanes[id])
      const other = away.length ? away[randomInt(away.length)] : undefined
      extras[id] = { lookout:other !== undefined ? { id:other, lane:lanes[other] } : null }
    }
  }
  card.reports.push({ rogue, lanes, auto, seen, extras, missing: lanes[rogue] })
  card.stage = shifts[index + 1]
  if (card.perks) card.perks = card.perks.map((_,i) => card.perks[(i + card.rotation) % 3])
  room.extensions = 0
  return true
}

export function parcelView({ card }, seat, reveal) {
  const { stage, crew, items, reports, rogues, inspector } = card
  const id = seat.id
  const parcel = {
    crew, count: rogues.length, items: items.slice(0, reports.length + 1),
    missing: reports.map(r => r.missing),
  }
  if (!reveal && stage !== 'accuse') parcel.perks = card.perks
  if (reveal) {
    parcel.result = { ...card.result, rogues, inspector,
      log: reports.map(({ rogue, lanes, auto }) => ({ rogue, lanes, auto })) }
  } else if (crew.includes(id)) {
    const bad = rogues.includes(id)
    parcel.file = {
      role: bad ? 'rogue' : inspector === id ? 'inspector' : 'sorter',
      partner: bad ? rogues.find(p => p !== id) : undefined,
      stealing: stage !== 'accuse' && rogues[reports.length % rogues.length] === id,
      clues: reports.map(r => ({ lane:r.lanes[id], seen:r.seen[id], auto:r.auto.includes(id), ...r.extras?.[id] })),
    }
  }
  return { prompt:'', stage, parcel, answer:seat.answer }
}

export function parcelScore({ card, players }) {
  const votes = Object.fromEntries(card.crew.map(id => [id, 0]))
  for (const { answer } of players) if (answer !== undefined) votes[answer]++
  const top = Math.max(...Object.values(votes))
  const leaders = top ? card.crew.filter(id => votes[id] === top) : []
  const caught = leaders.length === 1 && card.rogues.includes(leaders[0])
  card.result = { votes, leaders, caught }
  for (const p of players) {
    if (p.answer === undefined) continue
    const bad = card.rogues.includes(p.id)
    if (bad && !caught) p.gain = 1000
    if (!bad && caught) p.gain = 500
    if (!bad && card.rogues.includes(p.answer)) p.gain += 250
  }
}
