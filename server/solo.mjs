import { pressMatches } from '../shared/press.mjs'
import { distanceKm, positionOf } from '../shared/geography.mjs'

// Only numbers from finished rounds. Never keep a guess, a prompt or a seat
// identity for the final chart. Quizzes can be reviewed after scoring, so
// their personal best uses the settled score directly.
function result({ game, card }, { answer, gain }, multiplier) {
  switch (game) {
    case 'interval':
      return { max: 1000, ...(answer !== undefined ? { off: Math.abs(answer - card.targetMs) } : {}) }
    case 'estimate':
      return { max: 1000 * multiplier, hits: Number(gain > 0), total: 1 }
    case 'timeline':
      return { max: 1000 * multiplier, hits: gain / (250 * multiplier), total: 4 }
    case 'mix':
    case 'intro':
      return { max: 1000, hits: Number(gain > 0), total: 1 }
    case 'atlas': {
      const pin = positionOf(answer)
      return { max: 1000, ...(pin ? { off: distanceKm(pin, card.coordinates) } : {}) }
    }
    case 'poll':
      return { max: 600, hits: gain / 100, total: 6 }
    case 'circuit':
      return { max: 1000, hits: answer ? answer.length - 1 : 0, total: 8 }
    case 'recall':
      return { max: card.pattern.length * 150 + 300, hits: [...card.pattern].filter((v,i) => v === answer?.[i]).length, total: card.pattern.length }
    case 'press':
      return { max: card.pattern.length / 3 * 200 + 500, hits: pressMatches(card.pattern, answer ?? ''), total: card.pattern.length / 3 }
  }
}

export function noteSoloRound(room, doubled) {
  const [player] = room.players
  if (room.players.length !== 1 || player.token === null || room.teams || room.sharedPhone ||
      (room.soloRounds?.length ?? 0) !== room.round - 1) {
    delete room.soloRounds
    return
  }
  const round = result(room, player, doubled ? 2 : 1)
  if (round) (room.soloRounds ??= []).push({ score: player.gain, ...round })
}
