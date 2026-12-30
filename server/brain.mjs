import { brainPair, brainGuess, brainHintPoints, brainHit, mergeClues } from '../shared/brain.mjs'
import { shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'

export function brainDeal(room) {
  const [target] = take(room, 1)
  return { stage:'write', guesser:room.order[room.round - 1], target }
}

export function submitBrain({card}, player, value, extra) {
  const { word, aliases } = card.target
  if (card.stage === 'write') {
    check(player.id !== card.guesser, 'Wait for your clues.')
    const { texts, error } = brainPair(value, extra?.second, word, aliases)
    check(texts, error)
    player.answer = texts
  } else {
    check(player.id === card.guesser, 'Only the guesser can answer.')
    // A numeric zero requests the hint without submitting an answer.
    // Clue writers and finished turns are excluded.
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
  const entries = shuffle(players.flatMap(({ id, answer }) =>
    Array.isArray(answer) ? answer.map(text => ({ id, text })) : []))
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
    if (authors.length > 1) for (const id of authors) {
      const writer = players.find(p => p.id === id)
      if (writer) writer.gain += 500
    }
  }
}

export function brainView({card}, seat, reveal) {
  const { stage, guesser, target, clues } = card
  const brain = { guesser, category:target.category }
  const view = { stage, prompt:'', brain }
  if (reveal) {
    Object.assign(brain, { word:target.word, guess:card.guess, hit:card.hit, ...clues, hint:card.hint })
  } else if (stage === 'write') {
    if (seat.id !== 'host' && seat.id !== guesser) Object.assign(brain, {word:target.word,aliases:target.aliases})
    if (Array.isArray(seat.answer)) view.answer = seat.answer.join(' · ')
  } else {
    // Only the surviving words are public until the guess is in.
    Object.assign(brain, { kept:clues.kept, rescue:clues.rescue, length:target.word.length })
    // A writer can recognize their own surviving clues on their phone.
    // Keep every other author and discarded clue private until the reveal.
    const mine = clues.groups.filter(g => g.authors.includes(seat.id))
    if (mine.length) brain.mine = mine.filter(g => clues.kept.includes(g.text)).map(g => g.text)
    if (card.hint) brain.first = target.word[0]
  }
  return view
}
