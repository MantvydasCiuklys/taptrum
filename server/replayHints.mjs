import { promptGames, recentHintLimit } from '../shared/replayHints.mjs'
import { check } from './validation.mjs'

const guest = (room, seat) => room.players.includes(seat) && seat.token !== null && seat.id !== room.host.playerId
const available = (room, game) => room.game === game && !room.unpicked && room.customPacks?.[game]?.mode !== 'only'

// Each guest controls their own opt-ins. An earlier title stays available
// to withdraw even if the host has since switched to a different game.
export function wordHintView(room, seat) {
  if (!guest(room, seat)) return
  if (room.phase === 'reveal' && promptGames.includes(room.game) && room.wordCards?.length) {
    return { wordCards: room.wordCards }
  }
  if (room.phase !== 'lobby') return
  const freshWords = {}
  for (const game of promptGames) {
    if (available(room, game) || seat.seenWords?.[game]) freshWords[game] = !!seat.seenWords?.[game]
  }
  if (Object.keys(freshWords).length) return { freshWords }
}

export function setWordHints(room, seat, { game, seen, recent = [] }, valid) {
  check(room.phase === 'lobby' && guest(room, seat) && promptGames.includes(game),
    'Change this preference as a guest in the lobby.')
  if (seen === null) {
    delete seat.seenWords?.[game]
    return
  }
  check(available(room, game), 'Choose that game with built-in cards first.')
  check(valid(game, seen) && seen.length && valid(game, recent) && recent.length <= recentHintLimit &&
    recent.every(id => seen.includes(id)), 'Check the list of previously revealed cards.')
  const hints = seat.seenWords ??= {}
  hints[game] = { seen: [...seen], recent: [...recent] }
}

// Compute once per deal, even when everyone gets a different identity.
// Count guests first. Recent cards break ties, without letting one guest's
// history override the host's unseen cards or the selected categories.
export function wordRanks(room, cards) {
  const { game } = room
  if (game !== 'draw' && !promptGames.includes(game)) return
  let rank
  for (const player of room.players ?? []) {
    const hints = game === 'draw' ? player.seenDraw : player.seenWords?.[game]
    if (!hints || player.resting || player.token === null || player.id === room.host?.playerId ||
      !(player.socket || player.connected)) continue
    rank ??= new Uint8Array(cards.length)
    for (const id of hints.seen) rank[id] += 2
    for (const id of hints.recent) rank[id] |= 1
  }
  if (!rank) return
  if (game === 'imposter') {
    // Close words and Classic can share a label across two different IDs.
    const seen = new Set()
    const labels = card => [card.word, card.other].filter(Boolean).map(s => s.toLowerCase())
    cards.forEach((card, i) => {
      if (rank[i]) for (const label of labels(card)) seen.add(label)
    })
    cards.forEach((card, i) => {
      if (!rank[i] && labels(card).some(label => seen.has(label))) rank[i] = 1
    })
  }
  return rank
}
