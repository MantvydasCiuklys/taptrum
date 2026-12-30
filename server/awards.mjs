import { isTeam } from '../shared/games.mjs'

// Keep counters only. No submitted jokes, card text, images or private
// answers survive the game for the sake of an award.
export function trackRound(room) {
  const { card, game, players } = room
  if (isTeam(game) || ['bill','cross','relay'].includes(game) || room.flipTeams) return
  for (const p of players) {
    const stats = p.matchStats ??= {}
    if (room.round > 1) {
      const behind = players.filter(other => other.score > p.score).length
      stats.behind = Math.max(stats.behind ?? 0, behind)
    }
    if (game === 'imposter' && p.id !== card.imposter && p.id !== card.accomplice &&
        p.answer && (p.answer === card.imposter || p.answer === card.accomplice)) {
      stats.detective = (stats.detective ?? 0) + 1
    }
    if (game === 'quiz' && p.gain > 0) stats.trivia = (stats.trivia ?? 0) + 1
    if (game === 'draw' && room.drawer === p.id && p.gain > 0) stats.artist = p.gain / 500
    if (game === 'identity' && p.gain > 0) stats.identity = (stats.identity ?? 0) + 1
    if (game === 'soundbooth') {
      const clip = card.entries?.find(entry => entry.author === p.id)
      if (clip?.votes) stats.funny = (stats.funny ?? 0) + clip.votes
    }
  }
}

export function recordAwards(room, players) {
  const high = Math.max(0, ...players.map(p => p.score))
  for (const p of players) {
    const { behind, ...scores } = p.matchStats ?? {}
    const awards = p.awards ??= {}
    if (behind && p.score === high && high > 0) awards.comeback = Math.max(awards.comeback ?? 0, behind)
    if (room.game === 'punchline') scores.funny = p.score / 500
    if (room.game === 'flip' && !room.flipTeams) scores.flip = p.score
    for (const [kind,value] of Object.entries(scores)) {
      if (value > 0) awards[kind] = (awards[kind] ?? 0) + value
    }
  }
}

export function awardsView(players) {
  const awards = []
  for (const kind of ['wins','funny','comeback','detective','artist','trivia','identity','flip']) {
    const score = p => (kind === 'wins' ? p.wins : p.awards?.[kind]) ?? 0
    const count = Math.max(0, ...players.map(score))
    if (count < (kind === 'wins' ? 2 : 1)) continue
    const winners = players.filter(p => score(p) === count).map(p => p.id)
    awards.push({ kind, count, winners })
  }
  return awards
}
