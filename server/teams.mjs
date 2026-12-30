import { takesTeams, teamsFrom } from '../shared/teams.mjs'
import { controller } from './custom.mjs'
import { shuffle } from './deal.mjs'
import { check } from './validation.mjs'

const present = room => [...room.players, ...(room.waiting ?? [])].filter(p => p.token !== null && !p.resting)
const smaller = (room, except) => {
  const size = team => present(room).filter(p => p !== except && p.team === team).length
  return size(1) < size(0) ? 1 : 0
}

// Give anyone without a side to the smaller team.
export function seatTeams(room) {
  if (!room.teams && !room.tournament) return
  for (const p of [...room.players, ...(room.waiting ?? [])]) p.team ??= smaller(room, p)
}

export function changeTeams(room, seat, player, action) {
  check(room.phase === 'lobby', 'Change teams in the lobby.')
  if (action.op === 'switch') {
    const id = action.id ?? player.id
    check(id === player.id || controller(room, seat), 'Only the host can move other players.')
    const moved = room.players.find(p => p.id === id && p.token !== null)
    check(room.teams && moved, 'That player isn’t in the lobby.')
    moved.team = moved.team ? 0 : 1
    if (room.tournament) room.tournament.revision++
    return
  }
  check(controller(room, seat), 'Only the host can choose teams.')
  check(['on', 'off', 'shuffle'].includes(action.op), 'Choose how to play.')
  check(action.op === 'off' || takesTeams(room.game), 'This game has its own way of scoring.')
  room.teams = action.op !== 'off'
  // Switching teams off by accident shouldn't lose the sides people chose.
  if (action.op === 'off') return
  if (action.op === 'on' && [0, 1].every(team => present(room).some(p => p.team === team))) return seatTeams(room)
  for (const p of [...room.players, ...(room.waiting ?? [])]) delete p.team
  shuffle(present(room)).forEach((p, i) => { p.team = i % 2 })
  seatTeams(room)
  if (room.tournament) room.tournament.revision++
}

// Both sides need somebody. Otherwise everyone plays for themselves.
export function teamsPlaying(room) {
  if (!room.teams || !takesTeams(room.game) || room.sharedPhone || room.flipTeams) return false
  if (room.phase === 'lobby') return true
  const here = room.players.filter(p => p.token !== null)
  return [0, 1].every(team => here.some(p => p.team === team))
}

export function teamsView(room) {
  if (teamsPlaying(room)) return { teams: true }
  return room.phase === 'lobby' && takesTeams(room.game) && present(room).length >= teamsFrom ? { teams: false } : {}
}
