import { combineMatches, matchPoints } from '../shared/sync.mjs'
import { shuffle } from './deal.mjs'
import { check } from './validation.mjs'

// Keep the initial ballot private. A missing second vote leaves that
// player's original choice standing, including after a disconnect.
export function startDebate(room) {
  const { card, players } = room
  if (!room.settings?.dilemma?.debate || card.stage) return false
  const votes = players.filter(p => p.answer !== undefined)
  const totals = [0, 1].map(side => votes.filter(p => p.answer === side).length)
  if (totals.includes(0)) return false
  room.card = {
    stage: 'debate', choices: card, totals,
    first: Object.fromEntries(votes.map(p => [p.id, p.answer])),
  }
  for (const p of players) p.answer = undefined
  room.extensions = 0
  return true
}

export function finishDebate({card, players}) {
  card.switches = 0
  for (const p of players) {
    const side = card.first[p.id]
    if (side === undefined) continue
    if (p.answer === undefined) p.answer = side
    if (side !== p.answer) card.switches++
  }
}

export function canJudge(card, player) {
  return player.token !== null && !card.playoff.finalists.some(i => card.entries[i].author === player.id)
}

export function startPlayoff(room) {
  const { card, players } = room
  if (!room.settings?.punchline?.playoffs || card.stage !== 'vote' || card.entries.length < 3) return false
  const qualified = card.entries.map((_, i) => players.filter(p => p.answer === i).length)
  // Randomize a tied cut without giving an advantage to earlier writers.
  const finalists = shuffle(qualified.map((_, i) => i)).sort((a, b) => qualified[b] - qualified[a]).slice(0, 2)
  if (!qualified[finalists[1]]) return false
  const playoff = { finalists: shuffle(finalists), qualified }
  const jury = players.filter(p => canJudge({ ...card, playoff }, p))
  if (!jury.some(p => p.socket || p.connected)) return false
  card.playoff = playoff
  card.stage = 'playoff'
  for (const p of players) p.answer = undefined
  room.extensions = 0
  return true
}

export function playoffView(room, seat) {
  const { card } = room
  const entries = card.playoff.finalists.map(i => card.entries[i])
  const index = entries.findIndex(entry => entry.author === seat.id)
  const jury = room.players.filter(p => canJudge(card, p) && (p.socket || p.connected || p.answer !== undefined))
  return {
    choices: entries.map(entry => entry.text),
    ...(index < 0 ? {} : { mine: index }),
    jury: { voted: jury.filter(p => p.answer !== undefined).length, total: jury.length },
  }
}

export function scorePlayoff({card, players}) {
  const { finalists, qualified } = card.playoff
  // A phone votes for index 0 or 1. At reveal all replies return, so
  // translate those two positions back to the original reply indices.
  for (const p of players) {
    if (p.answer !== undefined) p.answer = finalists[p.answer]
  }
  card.entries.forEach(({ author }, i) => {
    const votes = players.filter(p => p.answer === i).length
    players.find(p => p.id === author).gain = (votes + qualified[i]) * 500
  })
}

export function reviewMatches(room, action) {
  check(room.game === 'sync' && room.phase === 'reveal' && room.round === action.round,
    'Only the current reveal can be changed.')
  const { card } = room
  check(action.revision === (card.revision ?? 0), 'These matches have changed. Pick the answers again.')
  if (action.undo === true) {
    check(card.previous?.length, 'There’s no merge to undo.')
    card.matches = card.previous.pop()
  } else {
    const indexes = action.groups
    check(Array.isArray(indexes) && indexes.length >= 2 && indexes.length <= card.matches.length &&
      new Set(indexes).size === indexes.length &&
      indexes.every(i => Number.isInteger(i) && i >= 0 && i < card.matches.length),
      'Choose at least two different answers.')
    card.previous ??= []
    card.previous.push(card.matches)
    card.matches = combineMatches(card.matches, indexes)
  }
  card.revision = action.revision + 1
  // Only replace the points for this round. Earlier rounds are untouched,
  // even when a host undoes several decisions in a row.
  for (const player of room.players) {
    const points = matchPoints(card.matches, player.id)
    // Keep Mind reader credit aligned with the revised score, including undo.
    const delta = Number(points >= 500) - Number(player.gain >= 500)
    if (delta) {
      const feats = player.feats ??= {}
      feats.reader = Math.max(0, (feats.reader ?? 0) + delta)
    }
    player.score += points - player.gain
    player.gain = points
  }
}
