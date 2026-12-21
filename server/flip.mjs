import { check, cleanText } from './validation.mjs'

// These seats belong to one handset. They have no credentials or heartbeat
// of their own and never enter the QR roster when the lobby reopens.
export function sharedPlayers(room, seat, input) {
  check(room.game === 'flip' && seat === room.host && room.phase === 'lobby' && !room.players.length,
    'Use one phone before anyone joins the room.')
  check(Array.isArray(input) && input.length >= 2 && input.length <= 12, 'Choose 2 to 12 players.')
  const names = Array.from(input, name => cleanText(name, 16))
  check(names.every(Boolean), 'Use up to 16 characters for each name.')
  check(new Set(names.map(name => name.toLowerCase())).size === names.length, 'Give each player a different name.')
  return names.map((name, avatar) => ({ id: 'local-' + avatar, name, avatar, connected: true, score: 0, gain: 0 }))
}

export function flipPlayer(room, seat) {
  const player = room.players.find(p => p.id === room.performance?.performer)
  // The paired TV also has id 'host'. Compare seat objects for private cards.
  if (player && (room.sharedPhone ? seat === room.host : seat === player)) return player
}

export function correctFlip(room, seat, { index, solved }) {
  const player = flipPlayer(room, seat)
  check(player, 'Only the guesser can correct the score.')
  const turn = room.performance
  check(Number.isInteger(index) && index >= 0 && index < turn.marks.length && typeof solved === 'boolean', 'Choose a card.')
  const mark = turn.marks[index]
  if (mark.solved === solved) return
  mark.solved = solved
  const change = solved ? 1 : -1
  turn.solved += change
  player.gain += change
  player.score += change
}
