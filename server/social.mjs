import { everydayHabits } from './decks/likely-levels.mjs'

// Only break ties between equally fresh cards. The same subject often has
// different wording, e.g. “your puppy” after “walking the dog”.
const subjects = [
  /\b(dog|puppy|cat|kitten|pet|bird|animal|zoo|mouse|horse|duck|squirrel|fish)s?\b/,
  /\b(chef|cook|breakfast|lunch|dinner|cereal|cafe|restaurant|menu|waiter|kitchen|food|meal|snack|bread|cheese|pizza|sandwich|pancake|cake|cookie|chocolate|fruit|ice cream)s?\b/,
  /\b(movie|film|actor|television|tv|cinema|cartoon|character|director|episode)s?\b/,
  /\b(sing|song|music|dance|drum|band|concert|instrument|singer|playlist|dancing|singing|sung)s?\b/,
  /\b(taxi|train|bus|plane|trip|suitcase|airport|hotel|holiday trip|tour|flight|travel|vacation|drive|car)s?\b/,
  /\b(team|win|won|sport|game|race|ball|score|trophy|stadium|referee|coach|match)s?\b/,
  /\b(party|birthday|wedding|guest|toast|event|invitation|parade)s?\b/,
  /\b(gift|present|shopping|store|shop|wrapping|ribbon|package)s?\b/,
  /\b(work|office|job|boss|meeting|employee|printer|project|manager)s?\b/,
  /\b(app|phone|screen|email|message|text|camera|photo|video|picture|selfie|chat)s?\b/,
  /\b(dragon|magic|superhero|magician|vampire|witch|monster|wizard|alien|fairy|ghost|villain)s?\b/,
  /\b(rain|beach|park|garden|tree|flower|cloud|plant|leaf|sunset|weather)s?\b/,
  /\b(house|home|door|couch|pillow|bed|bedroom|blanket|furniture|neighbor)s?\b/,
  /\b(santa|reindeer|elf|elves|chimney|sleigh|north pole)\b/,
  /\b(snow|snowman|snowball|ice|skating|winter)s?\b/,
  /\b(new year|midnight|resolution|countdown)s?\b/,
]

function describe(card) {
  const text = (Array.isArray(card) ? card.join(' ') : card).toLowerCase()
    .replace(/^(?:who’s most likely to|have you ever|something you|an?|the) /u, '')
  return {
    subject: subjects.findIndex(pattern => pattern.test(text)),
    opening: /^word (before|after) /u.test(text) ? 'word' : text.split(' ', 2).join(' '),
    habit: everydayHabits.has(card),
  }
}

export function socialIndex(game, cards) {
  const cues = cards.map(describe)
  return (ids, recent, round) => {
    if (ids.length < 2) return ids
    const previous = recent.slice(-4).map(i => cues[i])
    if (game === 'likely') {
      // Start with recognizable habits and save what-ifs for every third
      // round. Alternate as supplies converge to avoid a long run of one
      // kind at the end of a deck, especially after many short games.
      const habits = ids.filter(i => cues[i].habit)
      const other = ids.length - habits.length
      if (habits.length && other) {
        let daily = round % 3 !== 0
        const last = previous.at(-1)
        if (last?.habit && habits.length <= other) daily = false
        if (last && !last.habit && other <= habits.length) daily = true
        ids = daily ? habits : ids.filter(i => !cues[i].habit)
      }
    }
    if (!previous.length) return ids
    const varied = ids.filter(i => previous.every(c => c.opening !== cues[i].opening))
    if (varied.length) ids = varied
    const recentSubjects = previous.slice(-2).map(c => c.subject)
    const fresh = ids.filter(i => cues[i].subject < 0 || !recentSubjects.includes(cues[i].subject))
    return fresh.length ? fresh : ids
  }
}
