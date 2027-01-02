import ratings from './quiz-levels.json' with {type:'json'}
import {givesItselfAway, isFamiliar} from './quiz-known.mjs'
import {holidayTopic} from './winter-holidays.mjs'

// Fixed ratings for the first 50,000 IDs. Each letter corresponds to one
// card in its source group, in permanent history order. Originals were
// graded by hand. The larger reference packs also use subject recognition
// (e.g. chart position, publication popularity and city size), the type of
// clue and the specificity of the fact. New writes carry explicit levels.
const grade = {e:'easy', m:'medium', h:'hard'}

export function gradedQuiz(originals, reference, party) {
  const keys = Object.fromEntries(Object.entries(ratings).map(([name, lines]) => [name, lines.join('')]))
  const offsets = new Map()
  function apply(card, pack, priority) {
    const index = offsets.get(pack) ?? 0
    const difficulty = grade[keys[pack]?.[index]]
    if (!difficulty) throw Error('Missing quiz rating for '+pack+' #'+index)
    offsets.set(pack, index + 1)
    return {...card, difficulty, priority}
  }
  // Serve the new party cards first (2), then the original authored
  // questions (1), followed by specialist material and NBA records (0).
  // Familiar names come first there, and questions that give away their
  // own answer come last.
  const cards = originals.map((card, i) => apply(card, 'Originals', i >= 1000 && i < 1390 ? 0 : 1))
  for (const card of reference) cards.push({...apply(card, card.category, 0), familiar:isFamiliar(card), obvious:givesItselfAway(card)})
  for (const [pack, codes] of Object.entries(keys)) {
    if (offsets.get(pack) !== codes.length) throw Error('Unexpected quiz rating count for '+pack)
  }
  for (const [category,difficulty,question,answer,b,c,d,fact,quizArt] of party) {
    if (!Object.values(grade).includes(difficulty)) throw Error('Missing party rating for '+question)
    const correct = cards.length % 4
    const choices = [b,c,d]
    choices.splice(correct, 0, answer)
    // Seasonal questions come early only when the host picks their category.
    cards.push({category,difficulty,question,correct,choices,fact,...(quizArt ? {quizArt} : {}),priority:category===holidayTopic?1:2})
  }
  return cards
}
