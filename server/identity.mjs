import { clueOffer, clueScore } from '../shared/hints.mjs'
import { secondsFor } from '../shared/timing.mjs'
import { extensionMs } from '../shared/timing.mjs'
import { check } from './validation.mjs'

function progress(card, id) {
  return card.hints?.[id] ?? { opened: 0, spent: 0 }
}

export function openClue(room, player, action) {
  const remaining = room.endAt - Date.now()
  check(room.game === 'identity' && room.phase === 'play' && room.round === action.round &&
    remaining > 0 && room.pausedAt == null, 'This round has ended.')
  const { card } = room
  const mine = card.identities[player.id]
  check(mine && player.token !== null && player.answer === undefined, 'You don’t need a clue right now.')
  const { opened, spent } = progress(card, player.id)
  check(action.index === opened && opened < mine.clues.length, 'That clue is already open.')
  const total = secondsFor(room.game, room.settings?.identity?.pace) * 1000
  const { cost } = clueOffer(total, remaining - (room.extensions ?? 0) * extensionMs, opened, room.accuracyOnly)
  // A free offer can arrive just before the server deadline. Never
  // charge more than the displayed price. A late paid offer is free.
  check(!cost || action.cost === cost, 'That clue is almost free. Try again in a moment.')
  card.hints ??= {}
  card.hints[player.id] = { opened: opened + 1, spent: spent + cost }
}

export function clueAdjustment(room, id) {
  const { opened, spent } = progress(room.card, id)
  return clueScore(opened, spent, room.accuracyOnly)
}

export function identityView(room, seat, reveal) {
  const { card } = room
  const result = { prompt: '' }
  const mine = card.identities[seat.id]
  if (mine) {
    const { opened, spent } = progress(card, seat.id)
    result.category = mine.category
    result.clues = mine.clues.slice(0, opened)
    result.clueSpent = spent
    result.clueCount = mine.clues.length
  }
  if (reveal || mine) {
    result.identities = Object.fromEntries(Object.entries(card.identities)
      .filter(([id]) => reveal || id !== seat.id || seat.answer === true)
      .map(([id, identity]) => [id, identity.name]))
  }
  if (card.first) result.first = card.first
  if (reveal && !room.accuracyOnly) {
    result.unaided = room.players.filter(p => p.answer === true && !progress(card, p.id).opened).map(p => p.id)
  }
  return result
}
