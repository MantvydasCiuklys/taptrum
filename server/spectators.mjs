import { isTeam } from '../shared/games.mjs'

// A reservation isn't a player or a second TV. Keep its projection deliberately
// small and independent of all game-specific private views. No individual
// answers, uploads, player-written text, deck IDs, roles or host controls.
export function spectatorView(room, total) {
  const { phase, game, round, card } = room
  const members = room.players.filter(player => player.token !== null)
  const scored = !isTeam(game) && !['bill','relay','cross'].includes(game)
  /** @type {Record<string, any>} */
  const live = {
    phase, round, total,
    count: members.length,
    ...(room.pausedAt != null ? {paused:true} : {}),
    ...(scored ? {scores:members.map(({name, avatar, score}) => ({name, avatar, score}))
      .sort((a,b) => b.score - a.score)} : {}),
  }
  // Waiting players can try a built-in trivia question on their own phone.
  // Their guesses live only on that device and are never submitted for points.
  if (game === 'quiz' && card?.quizCard != null && phase !== 'final' && room.questionReview?.decision !== 'void') {
    live.quiz = {
      question: card.question, choices: card.choices,
      ...(phase === 'reveal' ? { correct:card.correct } : {}),
    }
  }
  return live
}
