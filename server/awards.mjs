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
    if (game === 'draw' && room.drawer === p.id && p.gain > 0) stats.artist = (stats.artist ?? 0) + p.gain / 500
    if (game === 'identity' && p.gain > 0) stats.identity = (stats.identity ?? 0) + 1
    if (game === 'flip' && room.performance?.performer === p.id) stats.flip = (stats.flip ?? 0) + room.performance.solved
  }
}

export function recordAwards(room, players) {
  const high = Math.max(0, ...players.map(p => p.score))
  for (const p of players) {
    const { behind, ...scores } = p.matchStats ?? {}
    const feats = p.feats ??= {}
    if (behind && p.score === high && high > 0) feats.comeback = Math.max(feats.comeback ?? 0, behind)
    for (const [kind,value] of Object.entries(scores)) {
      if (value > 0) feats[kind] = (feats[kind] ?? 0) + value
    }
  }
}
