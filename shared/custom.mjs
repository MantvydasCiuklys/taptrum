export const customGames = ['quiz', 'imposter', 'draw', 'mime', 'flip', 'relay', 'likely', 'punchline', 'sync', 'readroom', 'dilemma', 'photo']

// Games where a card's author has no advantage, so guests can add their own.
export const friendGames = ['likely', 'punchline', 'readroom', 'dilemma', 'photo', 'sync']
export const friendCardsEach = 3

// The host or remote must opt into this category explicitly.
export const flipAdult = 'After dark · 18+'

// Cosmetic edits shouldn't deal a question twice. Preserve meaningful
// symbols within a question (including mathematical operators).
export function questionKey(text) {
  const normalized = text.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,' ')
  return normalized.replace(/[\s?!.…¿！？]+$/u,'') || normalized
}

// Detect duplicate questions by their wording, but remember a played card
// only when the question, all four choices and the correct answer still match.
export const quizCardKey = card => JSON.stringify([card.question, card.choices, card.correct])

export function matchingQuizCards(before, used, after) {
  const keys = after.map(quizCardKey)
  return used.map(i => keys.indexOf(quizCardKey(before[i]))).filter(i => i >= 0)
}

export const customLimits = {
  cards: 60,
  quiz: 120, choice: 60,
  imposter: 48, hint: 50,
  draw: 60, mime: 80, flip: 36, relay: 80, likely: 120, punchline: 140, sync: 80,
  readroom: 120, dilemma: 140, photo: 80,
}

/**
 * Two options on one line, written as “Beach | Mountains” or the way people
 * say it: “Would you rather fly or be invisible?”
 * @param {string} text
 * @returns {[string, string] | undefined}
 */
export function twoOptions(text) {
  const said = text.replace(/^would you rather\s+/iu, '').replace(/[?.…]+$/u, '')
  const parts = said.split(said.includes('|') ? '|' : /,?\s+or\s+/iu).map(part => part.trim())
  const [one, two] = parts.map(part => part.charAt(0).toUpperCase() + part.slice(1))
  if (parts.length === 2 && one && two && one.toLowerCase() !== two.toLowerCase()) return [one, two]
}

// Guest, host and built-in prompts can describe the same card. In Split
// Decision, “Tea | Coffee” and “Would you rather coffee or tea?” are one vote.
const promptText = text => questionKey(text.replace(/[‘’]/gu, "'").replace(/[“”]/gu, '"'))
export function socialKey(game, card) {
  if (game === 'dilemma') {
    const pair = Array.isArray(card) ? card : twoOptions(card)
    if (pair) return JSON.stringify(pair.map(promptText).sort())
  }
  const value = promptText(typeof card === 'string' ? card : card.prompt)
  return game === 'likely' ? value.replace(/^who(?:'s| is) most likely to /u, '') : value
}
