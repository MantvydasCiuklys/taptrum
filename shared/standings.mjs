import { games, isTeam } from './games.mjs'

// These boards show live positions or running totals throughout the game.
const open = new Set(['flip', 'wake', 'shop', 'relay', 'cross', 'bill'])

// Keep the winner for the final screen on every device, including phones
// waiting for a seat. During the last reveal only round gains are public.
export function hidesStandings(room, total = room.total) {
  return room.phase === 'reveal' && !room.practice && room.round === total && total > 1 &&
    room.players.length > 2 && !!games[room.game].seconds && !isTeam(room.game) && !open.has(room.game)
}
