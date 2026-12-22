import { rulesFor } from './registry.mjs'

export const extensionMs = 30_000

export function isOpeningStage(room) {
  return ['clues', 'raise', 'write','edit','pitch','inspect','guess','study','tell','rank'].includes(room.card?.stage)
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
  if (player.id === room.drawer) return false
  return rulesFor(room).eligible?.(room, player) ?? true
}
