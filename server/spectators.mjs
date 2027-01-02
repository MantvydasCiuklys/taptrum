import { isTeam } from '../shared/games.mjs'
import { hidesStandings } from '../shared/standings.mjs'
import { tiebreakPending } from './tiebreak.mjs'

// A reservation isn't a player or a second TV. Keep its projection deliberately
// small and independent of all game-specific private views. No individual
// answers, uploads, player-written text, deck IDs, roles or host controls.
export function spectatorView(room, total, teams) {
  const { phase, game, round, card } = room
  const members = room.players.filter(player => player.token !== null)
  const scored = !isTeam(game) && !room.flipTeams && !['bill','relay','cross'].includes(game)
  const hold = scored && (hidesStandings(room, total) || tiebreakPending(room))
  // Sudden death leaves the original points tied. Only the public result
  // belongs in this view, never a player's guess or the list of IDs.
  const winners = phase === 'final' && room.tiebreak?.stage === 'done' ? room.tiebreak.leaders : []
  /** @type {Record<string, any>} */
  const live = {
    phase, round, total,
    count: members.length,
    ...(room.pausedAt != null ? {paused:true} : {}),
    ...(teams ? {teams:true} : {}),
    ...(hold ? {hold:true} : scored ? {scores:members.map(({id, name, avatar, score}) => ({
      name, avatar, score, ...(winners.includes(id) ? {winner:true} : {}),
    })).sort((a,b) => b.score - a.score || Number(!!b.winner) - Number(!!a.winner))} : {}),
  }
  // Offer a short, private challenge using only public, built-in prompts.
  // Do not reuse a player's view here. Even an empty seat can receive secret
  // hints or information about when other players submit their answers.
  if (!card || (phase !== 'play' && phase !== 'reveal')) return live
  const reveal = phase === 'reveal'
  if ((game === 'quiz' || game === 'vault') && card.quizCard != null && room.questionReview?.decision !== 'void') {
    live.quiz = {
      question: card.question, choices: card.choices,
      ...(card.quizArt ? {quizArt: card.quizArt} : {}),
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
