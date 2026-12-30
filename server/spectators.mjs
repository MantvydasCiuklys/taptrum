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
  // Offer a short, private challenge using only public, built-in prompts.
  // Do not reuse a player's view here. Even an empty seat can receive secret
  // hints or information about when other players submit their answers.
  if (!card || (phase !== 'play' && phase !== 'reveal')) return live
  const reveal = phase === 'reveal'
  if ((game === 'quiz' || game === 'vault') && card.quizCard != null && room.questionReview?.decision !== 'void') {
    live.quiz = {
      question: card.question, choices: card.choices,
      ...(reveal ? { correct: card.correct, fact: card.fact } : {}),
    }
  } else if (game === 'timeline') {
    const years = card.map(item => item.year)
    const first = Math.min(...years)
    // Two events can be from the same year. Credit either one.
    live.quiz = {
      question: 'Which happened first?', choices: card.map(item => item.event),
      ...(reveal ? { correct: years.indexOf(first), years } : {}),
    }
  } else if (game === 'poll') {
    const { rows, prompt, period, source, url, license, note } = card
    const percentages = rows.map(([,pct]) => pct)
    live.quiz = {
      question: prompt, choices: rows.map(([label]) => label), period,
      ...(reveal ? {
        correct: percentages.indexOf(Math.max(...percentages)), percentages,
        credit: { source, url, license, note },
      } : {}),
    }
  } else if (game === 'estimate') {
    live.estimate = {
      question: card.question, unit: card.unit,
      ...(reveal ? { correct: card.answer, fact: card.fact } : {}),
    }
  }
  return live
}
