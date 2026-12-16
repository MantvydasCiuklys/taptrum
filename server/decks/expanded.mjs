import bank from './quiz-bank.json' with {type:'json'}

// Frozen, offline snapshot. Each row is a prompt, the answer, three
// alternatives and the reveal. Append new packs after this one so browser
// history keeps referring to the original questions. See public/credits.html.
export const expandedQuiz = Object.entries(bank).flatMap(([category, rows]) =>
  rows.map(([question, answer, one, two, three, fact], index) => {
    const choices = [one, two, three]
    const correct = index % 4
    choices.splice(correct, 0, answer)
    return {category, question, choices, correct, fact}
  }))
