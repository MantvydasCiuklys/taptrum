import { games, isTeam } from '../shared/games.mjs'
import { roomAllows } from '../shared/family.mjs'
import { leadingTeams } from '../shared/teams.mjs'
import { recapView } from './recap.mjs'
import { teamsPlaying } from './teams.mjs'
import { check } from './validation.mjs'
import { recordTournament, tournamentView } from './tournament.mjs'
import { recordAwards } from './awards.mjs'
import { offerTiebreak, saveOutcome, tiebreakView } from './tiebreak.mjs'

const current = room => room.players.filter(player => player.token !== null)
const online = player => !!player.socket || player.connected === true
const validGame = id => typeof id === 'string' && Object.hasOwn(games, id)
const availableGame = room => id => validGame(id) && roomAllows(room, id)
const queueFor = room => (room.queue ?? []).filter(availableGame(room)).slice(0, 6)

function betweenGames(room) {
  check(room.phase === 'lobby' || room.phase === 'final', 'Choose what to play between games.')
}

export function editQueue(room, action) {
  betweenGames(room)
  check(action?.type === 'queue' && Array.isArray(action.games), 'Choose games for the queue.')
  check(action.games.length <= 6, 'Queue up to six games.')
  check([...action.games].every(availableGame(room)), 'Choose an available game for this room.')
  room.queue = [...action.games]
}

// The host can also pick any game straight from the results, which leaves
// the queue as it is.
export function nextGame(room, picked) {
  betweenGames(room)
  if (picked !== undefined) {
    check(availableGame(room)(picked), 'Choose an available game.')
    return picked
  }
  const [game, ...rest] = queueFor(room)
  check(game, 'The queue is empty.')
  room.queue = rest
  return game
}

export function nominate(room, seat, game) {
  betweenGames(room)
  check(current(room).includes(seat), 'Join as a player to suggest a game.')
  check(game === null || availableGame(room)(game), 'Choose an available game.')
  if (game === null) delete seat.nomination
  else {
    if (seat.skipped?.includes(game)) seat.skipped = seat.skipped.filter(id => id !== game)
    seat.nomination = game
  }
}

export function skipTonight(room, seat, game) {
  betweenGames(room)
  check(current(room).includes(seat) && online(seat), 'Join as a player to skip games.')
  check(game === null || availableGame(room)(game), 'Choose an available game.')
  if (game === null) delete seat.skipped
  else if (seat.skipped?.includes(game)) seat.skipped = seat.skipped.filter(id => id !== game)
  else {
    if (seat.nomination === game) delete seat.nomination
    seat.skipped = [...(seat.skipped ?? []), game]
  }
}

export function clearNominations(room) {
  for (const player of room.players) delete player.nomination
}

// Keep wins and suggestions on the seat, so removing a guest also removes
// their votes and identity from the night without rewriting previous games.
export function recordGame(room) {
  const night = room.night ??= { played: 0, games: [] }
  const { game, gameInstance } = room
  if (night.games.some(entry => entry.instance === gameInstance)) return
  // The result belongs to the roster at the finish. A later departure
  // can free a place, but cannot transfer the win to the runner-up.
  room.finishers = current(room).map(player => player.id)
  const number = ++night.played
  const entry = { game, number, instance: gameInstance, winnerCount: 0 }
  night.games.unshift(entry)
  if (night.games.length > 12) night.games.pop()
  recordTournament(room, entry)
  const winners = awardWins(room, entry)
  // Only live matches can open another round. Scores recorded directly
  // in the lobby have no running game to return to.
  if (room.phase !== 'lobby' && winners.length > 1 && !teamsPlaying(room)) offerTiebreak(room, winners)
  // A tie is a finished game even if everyone closes their phones here.
  // Sudden death can narrow its winners, never add a second result.
  saveOutcome(room)
}

function awardWins(room, entry) {
  const { game } = room
  const { number } = entry
  const winners = []
  if (isTeam(game) || game === 'relay') return winners
  // Beating nobody isn't a win for the standings.
  if (room.players.length < 2) return winners
  if (game === 'cross' && room.card.cross.winner === -1) return winners
  const players = current(room)
  recordAwards(room, players)
  const best = teamsPlaying(room) ? leadingTeams(players) : undefined
  // If an entire crew leaves, its opponent still has to match or beat
  // its score. Only guests still in the room can receive a win.
  const scores = game === 'bill' || game === 'cross' || (game === 'flip' && room.flipTeams) ? room.players : players
  const high = Math.max(0, ...scores.map(p => p.score))
  if (high <= 0) return winners
  for (const player of players) {
    if (best ? !best.includes(player.team) : player.score !== high) continue
    winners.push(player)
    entry.winnerCount++
    player.wins = (player.wins ?? 0) + 1
    player.recentWins = [number, ...(player.recentWins ?? []).filter(n => n > number - 12)]
  }
  return winners
}

export function nightView(room, seat) {
  const players = current(room)
  const night = {
    played: room.night?.played ?? 0,
    ...(room.tournament ? { tournament: tournamentView(room) } : {}),
    ...recapView(room, players),
    wins: Object.fromEntries(players.filter(p => p.wins > 0).map(p => [p.id, p.wins])),
    games: (room.night?.games ?? []).map(({ game, number, winnerCount, clubWinner }) => {
      const winners = players.filter(p => p.recentWins?.includes(number)).map(p => p.id)
      // Remember the size of a tie without retaining former players' names.
      return {game, number, winners, winnerCount: winnerCount ?? winners.length,
        ...(clubWinner != null ? { clubWinner } : {})}
    }),
  }
  // A guest on a break keeps their wins and private preferences. Only
  // players joining the next game influence the suggestions and Quick Mix.
  const playing = players.filter(p => !p.resting)
  const tally = new Map()
  for (const { nomination } of playing) {
    if (availableGame(room)(nomination)) tally.set(nomination, (tally.get(nomination) ?? 0) + 1)
  }
  const suggestions = Array.from(tally, ([game, votes]) => ({ game, votes }))
    .sort((a, b) => b.votes - a.votes || games[a.game].title.localeCompare(games[b.game].title, 'en'))
  const view = { queue: queueFor(room), night, suggestions }
  if (room.tiebreak) view.tiebreak = tiebreakView(room, seat)
  if (room.group) {
    view.group = { name: room.group.name }
    if (players.includes(seat)) view.group.saved = seat.unsaved ? 'no' : seat.member && !seat.provisional ? 'yes' : 'ask'
  }
  if (players.includes(seat)) {
    if (availableGame(room)(seat.nomination)) view.nomination = seat.nomination
    view.skipped = (seat.skipped ?? []).filter(availableGame(room))
  }
  if (seat === room.host || seat.id === room.remote) {
    // Only the union goes to Quick Mix. Use catalog order so the list
    // carries no player order, preference order or vote counts.
    const skipped = new Set(playing.filter(online).flatMap(p => p.skipped ?? []))
    view.excluded = Object.keys(games).filter(game => skipped.has(game))
  }
  return view
}
