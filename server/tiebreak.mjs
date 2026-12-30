import { take } from './deal.mjs'
import { check } from './validation.mjs'
import { secondsFor } from '../shared/timing.mjs'

// Each game contributes exactly one result with its original finishers.
export function saveOutcome(room) {
  const entry = room.night?.games[0]
  if (!room.recorded || !entry || entry.saved || entry.instance !== room.gameInstance) return
  const players = room.players.filter(p => p.token !== null && room.finishers.includes(p.id))
  const winners = players.filter(p => p.recentWins?.includes(entry.number))
  room.recorded({ game: entry.game, instance: entry.instance, players, winners })
  entry.saved = true
}

export function offerTiebreak(room, leaders) {
  if (leaders.length < 2 || room.sharedPhone || room.flipTeams || ['bill','cross'].includes(room.game)) return
  // With two players, both sides earn the same points for every successful
  // match or performance. The shared result is the point of these rounds.
  if (room.players.length === 2 && ['sync','mime','describe'].includes(room.game)) return
  room.tiebreak = { stage: 'offer', attempt: 0, leaders: leaders.map(p => p.id) }
}

export function tiebreakPending(room) {
  return room.phase === 'final' && room.tiebreak && room.tiebreak.stage !== 'done'
}

export function startTiebreak(room) {
  const tie = room.tiebreak
  check(tiebreakPending(room) && ['offer','tied'].includes(tie.stage), 'This tiebreaker is closed.')
  const players = room.players.filter(p => tie.leaders.includes(p.id) && p.token !== null)
  check(players.length >= 2 && players.every(p => p.socket || p.connected), 'Wait for the tied players to reconnect.')
  // Use the same history as Close Enough, independent of the current
  // game's categories, custom pack and hidden role data.
  const deck = { game: 'estimate', history: room.history }
  const [card] = take(deck, 1)
  room.history = deck.history
  room.tiebreak = {
    stage: 'answer', attempt: tie.attempt + 1, leaders: tie.leaders, card,
    guesses: {}, eligible: players.map(p => p.id),
  }
  return secondsFor('estimate', room.settings?.[room.game]?.pace) * 1000
}

export function submitTiebreak(room, player, value) {
  const tie = room.tiebreak
  check(room.phase === 'final' && tie?.stage === 'answer' && room.endAt > Date.now(), 'Time is up.')
  check(tie.eligible.includes(player.id) && player.token !== null, 'Only the tied leaders can answer.')
  check(!Object.hasOwn(tie.guesses, player.id), 'You’ve already answered.')
  check(Number.isInteger(value) && value >= 0 && value <= 999999, 'Enter a whole number from 0 to 999,999.')
  tie.guesses[player.id] = value
  return Object.keys(tie.guesses).length === tie.eligible.length
}

export function finishTiebreak(room) {
  const tie = room.tiebreak
  check(room.phase === 'final' && tie?.stage === 'answer', 'This tiebreaker is closed.')
  const distances = Object.entries(tie.guesses).map(([id, value]) => ({ id, distance: Math.abs(Number(value) - tie.card.answer) }))
  const best = Math.min(...distances.map(entry => entry.distance))
  const closest = distances.filter(entry => entry.distance === best).map(entry => entry.id)
  if (closest.length) {
    // recordGame already granted each tied player exactly one win.
    // Remove only eliminated players' credit for this specific match.
    const entry = room.night.games[0]
    check(entry.instance === room.gameInstance, 'The night has moved on.')
    for (const p of room.players) {
      if (!p.recentWins?.includes(entry.number) || closest.includes(p.id)) continue
      p.recentWins = p.recentWins.filter(n => n !== entry.number)
      p.wins = Math.max(0, p.wins - 1)
    }
    entry.winnerCount = closest.length
    const eliminated = tie.leaders.filter(id => !closest.includes(id))
    if (eliminated.length) room.narrowed?.(entry.instance, eliminated)
    tie.leaders = closest
  }
  tie.stage = tie.leaders.length === 1 ? 'done' : 'tied'
}

export function keepTie(room) {
  check(tiebreakPending(room) && room.tiebreak.stage !== 'answer', 'This tiebreaker is closed.')
  room.tiebreak.stage = 'done'
}

export function tiebreakView(room, seat) {
  const tie = room.tiebreak
  if (!tie || room.phase !== 'final') return
  const { stage, attempt, leaders, card, guesses, eligible } = tie
  const view = { stage, attempt, leaders }
  if (card) {
    Object.assign(view, { question: card.question, unit: card.unit, eligible })
    if (stage === 'answer') {
      view.count = Object.keys(guesses).length
      view.mine = guesses[seat.id]
    } else {
      Object.assign(view, { correct: card.answer, fact: card.fact, guesses })
    }
  }
  return view
}
