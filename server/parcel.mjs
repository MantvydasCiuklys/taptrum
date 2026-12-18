import { randomInt, shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'

const shifts = ['dispatch', 'collect', 'deliver', 'accuse']

export function parcelDeal(room) {
  const crew = room.players.filter(p => p.token !== null && (p.socket || p.connected)).map(p => p.id)
  const count = crew.length >= 8 ? 2 : 1
  // Redraw once on an overlap. A repeat is still possible, so last
  // round's culprit never has a guaranteed alibi.
  let order = shuffle(crew)
  if (order.slice(0, count).some(id => room.lastRogues?.includes(id))) order = shuffle(crew)
  const rogues = order.slice(0, count)
  room.lastRogues = rogues
  return { stage: shifts[0], crew, rogues, inspector: order[count], items: take(room, 3), reports: [] }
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
  for (const id of card.crew) {
    const peers = card.crew.filter(other => other !== id && lanes[other] === lanes[id])
    // Freeze a witness's clue at the shift boundary. Refreshing the
    // phone must never reveal another name from the same route.
    seen[id] = id === card.inspector || peers.length < 2 ? peers : [peers[randomInt(peers.length)]]
  }
  card.reports.push({ rogue, lanes, auto, seen, missing: lanes[rogue] })
  card.stage = shifts[index + 1]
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
  if (reveal) {
    parcel.result = { ...card.result, rogues, inspector,
      log: reports.map(({ rogue, lanes, auto }) => ({ rogue, lanes, auto })) }
  } else if (crew.includes(id)) {
    const bad = rogues.includes(id)
    parcel.file = {
      role: bad ? 'rogue' : inspector === id ? 'inspector' : 'sorter',
      partner: bad ? rogues.find(p => p !== id) : undefined,
      stealing: stage !== 'accuse' && rogues[reports.length % rogues.length] === id,
      clues: reports.map(r => ({ lane:r.lanes[id], seen:r.seen[id], auto:r.auto.includes(id) })),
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
