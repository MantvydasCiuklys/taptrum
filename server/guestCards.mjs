import { guestCardLimit, guestLength, promptKey } from '../shared/guestCards.mjs'
import { check, cleanText } from './validation.mjs'
import { randomInt } from './deal.mjs'

// This deck lasts for one game. It is separate from the host's custom
// packs and replay history, both of which may be saved on a device.
function available(room) {
  return !room.family && !room.unpicked && !room.sharedPhone && guestLength(room.game) > 0
}
function active(room) {
  return available(room) && room.guestDeck?.game === room.game && !room.customPacks?.[room.game]
}
function canSubmit(room, player) {
  return room.players.includes(player) && player.token !== null && !player.resting
}

export function validateGuestMode(room, action) {
  if (action.guestCards !== undefined) {
    check(available(room) && typeof action.guestCards === 'boolean', 'Guest cards aren’t available for this game.')
  }
  const enabled = action.guestCards ?? active(room)
  const custom = action.custom === undefined ? room.customPacks?.[room.game] : action.custom?.mode !== 'off'
  check(!enabled || !custom, 'Choose either guest cards or a custom pack.')
}

export function setGuestMode(room, enabled) {
  if (!enabled) delete room.guestDeck
  else if (!active(room)) {
    room.guestRevision = (room.guestRevision ?? 0) + 1
    room.guestDeck = { game: room.game, revision: room.guestRevision, entries: [] }
  }
}

export function guestView(room, player) {
  if (room.phase !== 'lobby' || !active(room)) return
  const { entries, revision } = room.guestDeck
  const view = { count: entries.length, revision }
  if (canSubmit(room, player)) {
    view.mine = entries.filter(entry => entry.owner === player.id).map(entry => entry.word)
  }
  return view
}

export function forgetGuestCards(room, player) {
  const deck = room.guestDeck
  if (deck) deck.entries = deck.entries.filter(entry => entry.owner !== player.id)
}

// The last reveal has ended. Keep the team's result, but don't leave
// even previously revealed guest words in a reconnect or saved snapshot.
export function finishGuestCards(room) {
  if (!room.guestDeck) return
  delete room.guestDeck
  if (room.game === 'draw') {
    room.card = ''
    room.guesses = []
  } else if (room.performance) {
    room.card = {}
    const turn = room.performance
    delete turn.lastWord
    if (turn.stealResult) turn.stealResult.word = ''
    for (const mark of turn.marks) mark.word = ''
  }
}

export function submitGuestCards(room, player, action) {
  check(room.phase === 'lobby' && active(room) && action.revision === room.guestDeck.revision,
    'This round of guest cards is closed.')
  check(canSubmit(room, player), 'Join as a player to send cards.')
  check(Array.isArray(action.words) && action.words.length <= guestCardLimit, 'Send up to three cards.')
  const entries = Array.from(action.words, input => {
    const word = cleanText(input, guestLength(room.game))
    check(word && promptKey(word), 'Use a short phrase with a letter or number.')
    return { owner: player.id, word }
  })
  check(new Set(entries.map(entry => promptKey(entry.word))).size === entries.length,
    'Use a different idea for each card.')
  forgetGuestCards(room, player)
  room.guestDeck.entries.push(...entries)
}

export function takeGuestPrompt(room, actorId) {
  if (!actorId || !active(room)) return
  const marks = room.performance?.marks ?? []
  // Alternate with built-in prompts. Reserve one guest prompt per
  // remaining turn when possible instead of exhausting them immediately.
  if (marks.length % 2) return
  const entries = room.guestDeck.entries
  const excluded = new Set(marks.map(mark => promptKey(mark.word)))
  if (room.performance?.lastWord) excluded.add(promptKey(room.performance.lastWord))
  for (const entry of entries) {
    if (entry.owner === actorId || entry.used) excluded.add(promptKey(entry.word))
  }
  const remainingTurns = Math.max(0, (room.order?.length ?? 0) - room.round)
  if ((marks.length || room.performance?.stealer) && remainingTurns) {
    const left = new Set(entries.filter(entry => !entry.used).map(entry => promptKey(entry.word)))
    if (left.size <= remainingTurns) return
  }
  const available = entries.filter(entry => !excluded.has(promptKey(entry.word)))
  if (!available.length) return
  const { word } = available[randomInt(available.length)]
  // If two friends submitted the same answer, neither should receive it
  // and a third person should see it just once. Never expose the authors.
  const key = promptKey(word)
  for (const entry of entries) if (promptKey(entry.word) === key) entry.used = true
  if (room.game === 'draw') return word
  if (room.game === 'flip') return { word, category: 'Guest' }
  return { word }
}
