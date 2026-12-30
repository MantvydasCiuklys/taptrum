import { rulesFor } from './registry.mjs'

export { extensionMs } from '../shared/timing.mjs'

export function isOpeningStage(room) {
  return ['clues', 'raise', 'write','edit','pitch','inspect','guess','study','tell','rank','memorize','compose'].includes(room.card?.stage)
}

/** @returns {any} */
function openVote({ card }) {
  card.stage = 'vote'
}

// Keep only what the second stage needs. In particular, discard individual
// hands completely before taking predictions and shuffle text before showing it.
export function openBallot(room) {
  const { ballot = openVote } = rulesFor(room)
  const hasOptions = ballot(room) !== false
  for (const p of room.players) p.answer = undefined
  room.extensions = 0
  return hasOptions
}

export function eligible(room, player) {
  if (room.game === 'draw' && room.card?.stage === 'chooseWord') return player.token !== null && room.drawer === player.id
  if (player.id === room.drawer) return false
  return rulesFor(room).eligible?.(room, player) ?? true
}
