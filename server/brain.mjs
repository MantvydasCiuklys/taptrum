import { brainClue, brainGuess, brainHintPoints, brainHit, mergeClues } from '../shared/brain.mjs'
import { shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'

export function brainDeal(room) {
  const [target] = take(room, 1)
  return { stage:'write', guesser:room.order[room.round - 1], target }
}

export function submitBrain({card}, player, value) {
  const { word, aliases } = card.target
  if (card.stage === 'write') {
    check(player.id !== card.guesser, 'Wait for your clues.')
    const { text, error } = brainClue(value, word, aliases)
    check(text, error)
    player.answer = text
  } else {
    check(player.id === card.guesser, 'Only the guesser can answer.')
    // A numeric zero requests the hint without submitting an answer.
    // Clue writers, finished turns and free rescue letters are excluded.
    if (value === 0) {
      check(!card.hint && card.clues.kept.length > 0, 'The first letter is already showing.')
      card.hint = true
      return
    }
    const guess = brainGuess(value)
    check(guess, 'Type your guess first.')
    player.answer = guess
  }
}

export function openBrain({card,players}) {
  const entries = shuffle(players.filter(p => p.answer !== undefined).map(p => ({id:p.id, text:p.answer})))
  card.clues = mergeClues(entries)
  card.stage = 'solve'
  return entries.length > 0 && players.some(p => p.id === card.guesser && p.token !== null)
}

export function scoreBrain({card, players}) {
  // A departed guesser can end the turn during writing.
  if (!card.clues) openBrain({card, players})
  const guesser = players.find(p => p.id === card.guesser)
  card.guess = guesser?.answer
  card.hit = brainHit(card.guess, card.target.word, card.target.aliases)
  if (!card.hit) return
  guesser.gain = card.hint ? brainHintPoints : 1000
  for (const { authors } of card.clues.groups) {
    if (authors.length === 1) players.find(p => p.id === authors[0]).gain = 500
  }
}

export function brainView({card}, seat, reveal) {
  const { stage, guesser, target, clues } = card
  const brain = { guesser, category:target.category }
  const view = { stage, prompt:'', brain }
  if (reveal) {
    Object.assign(brain, { word:target.word, guess:card.guess, hit:card.hit, groups:clues.groups, hint:card.hint })
  } else if (stage === 'write') {
    if (seat.id !== 'host' && seat.id !== guesser) Object.assign(brain, {word:target.word,aliases:target.aliases})
    if (seat.answer !== undefined) view.answer = seat.answer
  } else {
    // Only the surviving words are public until the guess is in.
    Object.assign(brain, { kept:clues.kept, removed:clues.removed, length:target.word.length })
    if (!clues.kept.length || card.hint) brain.first = target.word[0]
  }
  return view
}
