// Turn a list from a note, a spreadsheet or a chat into cards. Each line can
// hold a whole card, split by tabs, bars or semicolons. Quiz questions can
// also come as a question with its four answers underneath.

const bullet = /^\s*(?:[-•–]\s+|(?:Q(?:uestion)?\s*)?\d{1,3}\s*[.):]\s+)/iu
const letter = /^\(?([A-D])\s*[.):]\s*/iu
const answerLine = /^\s*(?:correct(?: answer)?|answer|ans)\s*[:=-]\s*(.+)$/iu
const asked = line => line.trim().replace(bullet, '').replace(/^\*\*(.+)\*\*$/u, '$1').replace(bullet, '')
const marked = /^\s*[*✓✔✅]+\s*|\s*(?:[*✓✔✅]+|\(correct\))\s*$/giu

function split(line) {
  const mark = ['\t', '|', ';'].find(mark => line.includes(mark))
  if (!mark) return [line.trim()]
  const parts = line.split(mark).map(part => part.trim())
  // A row copied from a Markdown table starts and ends with a bar.
  if (mark === '|' && !parts[0]) parts.shift()
  if (mark === '|' && !parts.at(-1)) parts.pop()
  return parts
}
const ruler = parts => parts.every(part => /^:?-{2,}:?$/.test(part))

/**
 * @param {string} question
 * @param {string[]} answers
 * @param {number} right
 * @param {(limit: number) => number} randomInt
 */
function quizCard(question, answers, right, randomInt) {
  const choices = answers.filter((_, i) => i !== right)
  const correct = randomInt(4)
  choices.splice(correct, 0, answers[right])
  return { question, choices, correct }
}

/**
 * @param {string} text
 * @param {(limit: number) => number} [randomInt]
 */
export function pastedQuiz(text, randomInt = limit => Math.floor(Math.random() * limit)) {
  /** @type {{ question: string, choices: string[], correct: number }[]} */
  const cards = []
  /** @type {{ question: string, answers: string[], right: number } | undefined} */
  let open
  const fail = message => { throw new Error('Question ' + (cards.length + 1) + ' · ' + message) }
  function finish() {
    if (!open) return
    const { question, answers, right } = open
    if (answers.length !== 4) fail('Add four answers, with the right one first. We found ' + answers.length + '.')
    cards.push(quizCard(question, answers, Math.max(0, right), randomInt))
    open = undefined
  }
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue
    const parts = split(line)
    if (parts.length > 1) {
      finish()
      if (ruler(parts)) continue
      const [question, ...answers] = parts
      if (answers.length !== 4) fail('Put a question and four answers on the line. We found ' + answers.length + (answers.length === 1 ? ' answer.' : ' answers.'))
      const right = answers.findIndex(answer => answer.search(marked) >= 0)
      cards.push(quizCard(asked(question), answers.map(a => a.replace(marked, '')), Math.max(0, right), randomInt))
      continue
    }
    const key = open && line.match(answerLine)
    if (open && key) {
      const named = key[1].trim()
      const byName = open.answers.findIndex(answer => answer.toLowerCase() === named.replace(letter, '').toLowerCase())
      open.right = byName >= 0 ? byName : /^\(?[A-D]\b/i.test(named) ? 'abcd'.indexOf(named.replace('(', '')[0].toLowerCase()) : -1
      if (open.right < 0) fail('“' + named + '” isn’t one of the answers.')
      finish()
      continue
    }
    if (open?.answers.length === 4) finish()
    if (!open) open = { question: asked(line), answers: [], right: -1 }
    else {
      let answer = line.replace(/^\s*[-•–]\s+/u, '').trim()
      if (answer.search(marked) >= 0) open.right = open.answers.length
      answer = answer.replace(marked, '')
      // “A) Kaunas” loses its letter, but only where that letter belongs.
      const label = answer.match(letter)?.[1].toUpperCase()
      open.answers.push((label === 'ABCD'[open.answers.length] ? answer.replace(letter, '') : answer).replace(marked, '').trim())
    }
  }
  finish()
  return cards
}

/** @param {string} text */
export function pastedSecrets(text) {
  return text.split(/\r?\n/).filter(line => line.trim()).map(split).filter(parts => !ruler(parts)).map(([word, category = '', other]) =>
    ({ word: word.replace(bullet, ''), category, ...(other ? { other } : {}) }))
}
