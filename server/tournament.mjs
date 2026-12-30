import { isTeam } from '../shared/games.mjs'
import { shuffle } from './deal.mjs'
import { check } from './validation.mjs'

const roster = room => room.players.filter(p => p.token !== null)
const groups = players => [0,1].map(side => players.filter(p => p.club === side))

// Each player's side travels with the seat, including through a break,
// a host transfer or a lost connection. No separate list of names to keep.
export function assignClub(room, player) {
  if (!room.tournament || player.club != null) return
  const [gold, blue] = groups([...roster(room), ...(room.waiting ?? [])])
  player.club = gold.length <= blue.length ? 0 : 1
}

export function editTournament(room, { request, revision, id }) {
  check(room.phase === 'lobby' && !room.flow, 'Choose tournament teams in the lobby.')
  const current = room.tournament
  const players = roster(room)
  check((current?.revision ?? 0) === revision, 'The teams have changed.')
  if (!current) {
    check(request === 'start', 'Start a tournament first.')
    room.tournament = { active: true, wins: [0,0], games: 0, revision: 1 }
  } else {
    switch (request) {
      case 'pause': current.active = false; break
      case 'resume': current.active = true; break
      case 'reset':
        current.wins = [0,0]
        current.games = 0
        delete current.last
        break
      case 'move': {
        const player = players.find(p => p.id === id)
        check(player, 'That player left the room.')
        player.club = 1 - player.club
        break
      }
      case 'shuffle': break
      default: check(false, 'Choose a tournament setting.')
    }
    current.revision++
  }
  if (request === 'start' || request === 'shuffle') {
    shuffle(players).forEach((p,i) => { p.club = i % 2 })
  }
}

function crewGame(room) {
  return room.game === 'cross' || room.game === 'bill' || (room.game === 'flip' &&
    (room.phase === 'lobby' ? room.settings?.flip?.teamRelay && roster(room).filter(p => !p.resting).length >= 4 : room.flipTeams))
}

function reason(room, teams) {
  if (room.sharedPhone) return 'shared'
  if (isTeam(room.game) || room.game === 'relay') return 'group'
  if (teams.some(side => !side.length)) return 'missing'
  if (crewGame(room) && room.game !== 'cross' && teams.some(side => side.length < 2)) return 'split'
  if (room.game === 'flip' && crewGame(room) && Math.abs(teams[0].length - teams[1].length) > 1) return 'split'
}

export function tournamentCrews(room) {
  if (!room.tournament?.active || room.sharedPhone) return
  const sides = groups(room.players)
  if (sides.some(side => side.length < (room.game === 'cross' ? 1 : 2))) return
  if (room.game === 'flip' && Math.abs(sides[0].length - sides[1].length) > 1) return
  return sides.map(side => shuffle(side.map(p => p.id)))
}

export function tournamentView(room) {
  const tournament = room.tournament
  if (!tournament) return
  const players = roster(room)
  const teams = groups(players).map(side => side.map(p => p.id))
  const view = { ...tournament, teams }
  if (room.phase === 'lobby' && tournament.active) {
    const active = players.filter(p => !p.resting && (p.socket || p.connected))
    view.reason = reason(room, groups(active))
    if (!view.reason && crewGame(room)) view.crews = true
  }
  return view
}

export function recordTournament(room, entry) {
  const tournament = room.tournament
  if (!tournament?.active) return
  // Compare exact averages, not rounded scores. A seat leaving during
  // the match cannot remove a low score to change the result.
  const teams = groups(room.players)
  const why = reason(room, teams)
  if (why) {
    tournament.last = { number: entry.number, reason: why }
    return
  }
  const counts = teams.map(side => side.length)
  const totals = teams.map(side => side.reduce((n,p) => n + p.score, 0))
  const gap = totals[0] * counts[1] - totals[1] * counts[0]
  const winner = gap === 0 ? -1 : gap > 0 ? 0 : 1
  if (winner === -1 && totals[0] === 0) {
    tournament.last = { number: entry.number, reason: 'zero' }
    return
  }
  const crews = !!crewGame(room)
  const result = { number: entry.number, counts, totals, winner, crews }
  tournament.last = result
  tournament.games++
  for (const index of [0,1]) {
    if (winner === index || winner === -1) tournament.wins[index]++
  }
  entry.clubWinner = winner
}
