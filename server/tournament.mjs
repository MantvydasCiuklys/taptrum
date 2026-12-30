import { isTeam } from '../shared/games.mjs'
import { relayPlan, teamsFrom } from '../shared/teams.mjs'
import { shuffle } from './deal.mjs'
import { check } from './validation.mjs'

const roster = room => room.players.filter(p => p.token !== null)
const playing = p => !p.resting && (p.socket || p.connected)
const groups = players => [0,1].map(side => players.filter(p => p.team === side))

// Each player's side travels with the seat, including through a break,
// a host transfer or a lost connection. No separate list of names to keep.
export function assignClub(room, player) {
  if (!room.tournament || player.team != null) return
  const [coral, blue] = groups([...roster(room), ...(room.waiting ?? [])].filter(p => !p.resting))
  player.team = coral.length <= blue.length ? 0 : 1
}

export function editTournament(room, { request, revision, id, seats }) {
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
        player.team = 1 - player.team
        break
      }
      case 'balance': {
        check(current.active && room.game === 'flip' && room.settings?.flip?.teamRelay && !room.sharedPhone,
          'Choose a team relay first.')
        // Disconnects, arrivals and rests don't change the tournament
        // revision. Never apply a confirmation to a different lineup.
        const active = players.filter(playing)
        const plan = relayPlan(active)
        check(plan?.moved.length && Array.isArray(seats) && seats.length === active.length &&
          active.every((p, i) => p.id === seats[i]), 'The lineup changed. Check the teams again.')
        for (const player of plan.moved) player.team = plan.target
        break
      }
      case 'shuffle': break
      default: check(false, 'Choose a tournament setting.')
    }
    current.revision++
  }
  if (request === 'start' || request === 'shuffle') {
    if (request === 'start' && groups(players).every(side => side.length)) {
      for (const player of players) assignClub(room, player)
    } else {
      shuffle(players.filter(p => !p.resting)).forEach((p,i) => { p.team = i % 2 })
    }
    for (const player of [...players, ...(room.waiting ?? [])]) assignClub(room, player)
  }
}

function crewGame(room) {
  return room.game === 'cross' || room.game === 'bill' || (room.game === 'flip' &&
    (room.phase === 'lobby' ? room.settings?.flip?.teamRelay && roster(room).filter(playing).length >= teamsFrom : room.flipTeams))
}

function reason(room, teams) {
  if (room.sharedPhone) return 'shared'
  if (isTeam(room.game) || room.game === 'relay') return 'group'
  if (teams.some(side => !side.length)) return 'missing'
  if (crewGame(room) && room.game !== 'cross' && teams.some(side => side.length < 2)) return 'split'
  if (room.game === 'flip' && crewGame(room) && Math.abs(teams[0].length - teams[1].length) > 1) return 'split'
}

export function tournamentCrews(room) {
  const inRelay = room.game === 'flip' && room.teams
  if ((!room.tournament?.active && !inRelay) || room.sharedPhone) return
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
    const active = players.filter(playing)
    view.reason = reason(room, groups(active))
    if (!view.reason && crewGame(room)) view.crews = true
  }
  return view
}

export function recordTournament(room, entry) {
  const tournament = room.tournament
  if (!tournament?.active) return
  // Match the in-game team board, including its treatment of departures.
  // Crew games keep their own shared score until the end of the game.
  const teams = groups(crewGame(room) ? room.players : roster(room))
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
