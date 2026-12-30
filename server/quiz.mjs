// Fixed levels are strict filters. In a mix, open with an accessible win,
// give the room a breather between tougher picks and save one for the end.
import { isFamilyTopic } from '../shared/family.mjs'
export const difficulties = ['easy', 'medium', 'hard']
const wave = ['easy','medium','easy','medium','hard']
export function selectedDifficulty(room) {
  return room.settings?.[room.game]?.difficulty ?? 'mixed'
}

// Adjust only on answered built-in questions. In Bank It, count the
// original sealed guesses, never the later votes about whom to trust.
// Store only the group's accuracy, not individual skill ratings.
export function adjustDifficulty(room) {
  const { card, game } = room
  if ((game !== 'quiz' && game !== 'vault') || selectedDifficulty(room) !== 'adaptive' || card.quizCard == null) return
  const answers = game === 'vault' ? Object.values(card.guesses) : room.players.map(p => p.answer).filter(Number.isInteger)
  if (!answers.length) return
  const accuracy = answers.filter(a => a === card.correct).length / answers.length
  const recent = (2 * accuracy + (room.adaptive?.accuracy ?? accuracy)) / 3
  const change = recent >= 2/3 ? 1 : recent <= 1/3 ? -1 : 0
  const at = difficulties.indexOf(card.difficulty)
  const target = difficulties[Math.max(0, Math.min(difficulties.length - 1, at + change))]
  room.adaptive = { target, accuracy }
}

function targetLevel(room, offset = 0) {
  const fixed = selectedDifficulty(room)
  if (fixed === 'adaptive') return room.adaptive?.target ?? 'easy'
  if (fixed !== 'mixed') return fixed
  const length = room.lengths?.[room.game] ?? (room.game === 'vault' ? 6 : 7)
  const index = Math.max(0, (room.round ?? 1) - 1) + offset
  // Count only built-in turns. Alternating with a custom pack should
  // still give the group the same arc as a shorter built-in game.
  const turns = room.game === 'quiz' && room.customPacks?.quiz?.mode === 'mix' && room.quizTurns
  const turn = turns ? turns.indexOf(index + 1) : index % length
  return mixedLevel(turn, turns ? turns.length : length)
}

function mixedLevel(turn, length) {
  const last = length - 1
  if (turn <= 0) return 'easy'
  if (turn === last) return 'hard'
  if (turn === last - 1) return 'medium'
  return wave[turn % wave.length]
}

const rank = card => card.priority || (card.obvious ? -1 : card.familiar ? .5 : 0)

// Index once. Each cell has one topic, one difficulty and one editorial
// priority, with familiar names ahead of the rest of the reference bank and
// questions that give themselves away behind it.
// The cache is disposable (a Worker can rebuild it on a cold read).
export function quizIndex(cards, groups, randomInt) {
  const cells = []
  const answers = cards.map(c => c.choices[c.correct])
  const cellFor = new Uint16Array(cards.length)
  const byTopic = groups.map(({name,indexes}, topic) => {
    const buckets = []
    for (const level of difficulties) {
      for (const priority of [2,1,.5,0,-1]) {
        const ids = indexes.filter(id => cards[id].difficulty === level && rank(cards[id]) === priority)
        if (!ids.length) continue
        const slot = cells.length
        for (const id of ids) cellFor[id] = slot
        // Upper bound on any answer's share, even as the live pool shrinks.
        const counts = new Map()
        let largest = 1
        for (const id of ids) {
          const answer = answers[id]
          const count = (counts.get(answer) ?? 0) + 1
          counts.set(answer, count)
          largest = Math.max(largest, count)
        }
        const cell = {slot, name, topic, level, priority, ids, largest}
        buckets.push(cell)
        cells.push(cell)
      }
    }
    return buckets
  })
  const supplies = new WeakMap()
  const full = cells.map(cell => cell.ids.length)
  function supply(history) {
    if (!history) return full
    if (!supplies.has(history)) {
      const counts = full.slice()
      for (let i=0; i<cards.length; i++) if (history.draws[i]) counts[cellFor[i]]--
      supplies.set(history, counts)
    }
    return supplies.get(history)
  }
  function remember(previous, updated, dealt) {
    const counts = supply(previous).slice()
    for (const id of dealt) if (!previous.draws[id]) counts[cellFor[id]]--
    supplies.set(updated, counts)
  }
  function browse(room) {
    const counts = supply(room.history?.quiz)
    const difficulty = selectedDifficulty(room)
    let size = 0, fresh = 0
    const topics = []
    groups.forEach(({name}, topic) => {
      if (room.family && !isFamilyTopic('quiz', name)) return
      const levels = {easy:{size:0,fresh:0,party:0},medium:{size:0,fresh:0,party:0},hard:{size:0,fresh:0,party:0}}
      const summary = {name,size:0,fresh:0,party:0,levels}
      for (const {level,slot,ids,priority} of byTopic[topic]) {
        levels[level].size += ids.length
        levels[level].fresh += counts[slot]
        if (priority >= 1) levels[level].party += counts[slot]
        if (difficulties.includes(difficulty) && difficulty !== level) continue
        summary.size += ids.length
        summary.fresh += counts[slot]
        if (priority >= 1) summary.party += counts[slot]
      }
      size += summary.size
      fresh += summary.fresh
      topics.push(summary)
    })
    return {size,fresh,topics}
  }

  const familyCells = cells.filter(cell => isFamilyTopic('quiz', cell.name))
  const forLevel = (room) => {
    const level = selectedDifficulty(room)
    const available = room.family ? familyCells : cells
    return difficulties.includes(level) ? available.filter(cell => cell.level === level) : available
  }
  const matching = (options, names) => names.length ? options.filter(cell => names.includes(cell.name)) : options
  const pool = (room, names) => matching(forLevel(room), names).flatMap(cell => cell.ids)

  // Guest preferences only break ties among the host's least-used cards.
  const optedIn = (room, player) => player.seenQuiz?.length && !player.resting &&
    player.token !== null && player.id !== room.host?.playerId && (player.socket || player.connected)
  // Each opt-in replaces the seat's list. Recheck which lists are active
  // on every deal, without retaining departed guests' individual histories.
  const guestTallies = new WeakMap()
  function guestCounts(room) {
    const sources = (room.players ?? []).filter(p => optedIn(room, p)).map(p => p.seenQuiz)
    if (!sources.length) {
      guestTallies.delete(room)
      return
    }
    const cached = guestTallies.get(room)
    if (cached?.size === sources.length && sources.every(ids => cached.sources.has(ids))) return cached.counts
    const counts = new Uint8Array(cards.length)
    for (const ids of sources) for (const id of ids) counts[id]++
    guestTallies.set(room, { size: sources.length, sources: new WeakSet(sources), counts })
    return counts
  }
  function guestCandidates(room, ids) {
    const counts = guestCounts(room)
    if (!counts) return ids
    let min = Infinity
    for (const id of ids) min = Math.min(min, counts[id])
    return ids.filter(id => counts[id] === min)
  }

  // A random category lasts for the entire game. Look ahead so a topic
  // with thousands of reference cards doesn't beat a full party round.
  // Use the host's normal history to rotate topics even across rooms.
  function randomTopics(room, choices, rounds) {
    if (choices.length < 2 || !rounds) return choices
    const level = selectedDifficulty(room)
    const counts = supply(room.history?.quiz)
    const guests = guestCounts(room)
    const need = {easy:0, medium:0, hard:0}
    // Adaptive starts easy and moves at most one level on each answer.
    // Budget for the longest possible streak at each level.
    if (level === 'adaptive') difficulties.forEach((key, i) => { need[key] = Math.max(0, rounds - i) })
    else if (level === 'mixed') for (let i=0; i<rounds; i++) need[mixedLevel(i, rounds)]++
    else need[level] = rounds
    const available = new Map(choices.map(topic => [topic.name, topic]))
    let best = Infinity, least = Infinity, result = []
    groups.forEach(({name}, i) => {
      const topic = available.get(name)
      if (!topic) return
      const stock = {easy:0, medium:0, hard:0}
      for (const cell of byTopic[i]) {
        if (cell.priority < 1 || !counts[cell.slot]) continue
        if (!guests) stock[cell.level] += counts[cell.slot]
        else for (const id of cell.ids) if (!guests[id] && !room.history?.quiz?.draws[id]) stock[cell.level]++
      }
      const short = difficulties.reduce((n, key) => n + Math.max(0, need[key] - stock[key]), 0)
      const played = Math.floor((topic.size - topic.fresh) / rounds)
      if (short < best || (short === best && played < least)) {
        result = []
        best = short
        least = played
      }
      if (short === best && played === least) result.push(topic)
    })
    return result
  }

  // In a mix it is better to change the pace for a few turns than to
  // serve encyclopedia entries while authored questions are still fresh.
  // Fixed levels were filtered by forLevel. Adaptive follows the table.
  function pickCell(options, target, recent, adaptive) {
    if (!adaptive) {
      const party = options.filter(cell => cell.priority >= 1)
      if (party.length) options = party
    }
    const exact = options.filter(cell => cell.level === target)
    if (exact.length) options = exact
    else if (adaptive) {
      // Prefer a nearby level if the requested one has run out. The
      // selected category and unseen cards still take precedence.
      const nearest = options.filter(cell => cell.level === 'medium')
      if (nearest.length) options = nearest
    }
    if (adaptive) {
      // Two selected topics may run out of the same level at different
      // times. Keep the chosen level and use its party cards first.
      const party = options.filter(cell => cell.priority >= 1)
      if (party.length) options = party
    }
    const topics = recent.map(id => cells[cellFor[id]].topic)
    const varied = options.filter(cell => cell.topic !== topics.at(-1))
    if (varied.length) options = varied
    let best = -Infinity
    for (const cell of options) best = Math.max(best, cell.priority)
    options = options.filter(cell => cell.priority === best)
    let oldest = Infinity
    for (const cell of options) oldest = Math.min(oldest, topics.lastIndexOf(cell.topic))
    const pool = options.filter(cell => topics.lastIndexOf(cell.topic) === oldest)
    return pool[randomInt(pool.length)]
  }

  // Widening is an explicit host choice. For Adaptive it is per level,
  // so a group that needs an easier question is not forced to move up.
  // Mixed can use all of the selected party cards before changing topic.
  function freshCells(room, names, previous, widen, allowed) {
    const counts = supply(previous)
    const available = forLevel(room).filter(cell => counts[cell.slot] && (!allowed || cell.ids.some(allowed)))
    const selected = matching(available, names)
    if (!widen) return selected
    const party = available.filter(cell => cell.priority >= 1)
    if (selectedDifficulty(room) === 'adaptive') {
      const target = targetLevel(room)
      const exact = party.filter(cell => cell.level === target)
      if (exact.length && !exact.some(cell => names.includes(cell.name))) return exact
    }
    if (party.length && !selected.some(cell => cell.priority >= 1)) return party
    return selected.length ? selected : available
  }

  // A custom card can match a built-in question, so the slower path
  // must apply the same per-game exclusions before expanding a topic.
  function widerPool(room, names, previous, eligible) {
    const allowed = id => !previous.draws[id] && eligible(id)
    return freshCells(room, names, previous, true, allowed).flatMap(cell => cell.ids.filter(allowed))
  }

  // Prefer a cell with at least one card nobody has seen. If every
  // host-fresh card overlaps a guest's history, fall back to comparing
  // guest counts across the full pool. Custom packs also need that path.
  function freshPool(room, names, previous, widen) {
    if (room.customPacks?.[room.game]) return
    const choices = freshCells(room, names, previous, widen)
    if (!choices.length) return
    const guests = guestCounts(room)
    const available = guests ? choices.filter(cell =>
      cell.ids.some(id => !previous.draws[id] && !guests[id])) : choices
    if (!available.length) return
    const { ids } = pickCell(available, targetLevel(room), previous.recent, selectedDifficulty(room) === 'adaptive')
    return guests ? ids.filter(id => !guests[id]) : ids
  }

  function pick(room, candidates, recent, fast, offset) {
    let ids = candidates
    if (!fast && candidates.length > 1) {
      ids = guestCandidates(room, ids)
      const slots = new Set()
      for (const id of ids) slots.add(cellFor[id])
      const cell = pickCell([...slots].map(slot => cells[slot]), targetLevel(room, offset), recent, selectedDifficulty(room) === 'adaptive')
      ids = ids.filter(id => cellFor[id] === cell.slot)
    }
    // A streak of “France” or “the 1990s” as the right answer feels like
    // a repeat, even if the questions are different. Prefer other answers
    // within this same category, level and history tier when possible.
    if (ids.length > 1 && recent.length) ids = spaceAnswers(answers, ids, recent, cellFor, cells[cellFor[ids[0]]])
    const round = (room.round ?? 1) + offset
    const turns = room.game === 'quiz' && room.customPacks?.quiz?.mode === 'mix' && room.quizTurns
    return variedPick(cards, ids, recent, randomInt, turns ? turns.indexOf(round) : round - 1)
  }
  return {browse, pool, freshPool, widerPool, pick, remember, randomTopics}
}

// Keep a six-answer gap where the supply allows it. In a specialist pack,
// one answer can account for over a quarter of the remaining questions.
// Always postponing that answer would leave a long run of identical answers
// at the end. Spread the abundant answers over the remaining turns instead.
function spaceAnswers(answers, ids, recent, cellFor, cell) {
  const previous = recent.slice(-6).reverse()
  const used = previous.map(id => answers[id])
  const size = ids.length
  if (size >= 3 && cell.largest > 1 && cell.largest * 4 > size &&
    previous.filter(id => cellFor[id] === cell.slot).length >= 2) {
    const counts = new Map()
    for (const id of ids) {
      const answer = answers[id]
      counts.set(answer, (counts.get(answer) ?? 0) + 1)
    }
    if (counts.size === 1) return ids
    const due = new Set()
    for (const [answer, count] of counts) {
      if (count < 2 || count * 4 <= size) continue
      const age = used.indexOf(answer)
      const gap = Math.max(2, Math.ceil(size / count))
      if (age === -1 || age + 1 >= gap) due.add(answer)
    }
    if (due.size) return ids.filter(id => due.has(answers[id]))
  }
  // Relax only the oldest exclusion if the pool is very small.
  let gap = -1
  let pool = []
  for (const id of ids) {
    const age = used.indexOf(answers[id])
    const distance = age === -1 ? previous.length : age
    if (distance > gap) {
      gap = distance
      pool = [id]
    } else if (distance === gap) pool.push(id)
  }
  return pool
}

// Final soft preference only. Host and guest history, category, difficulty,
// editorial priority and answer spacing are already settled.
const phrase = text => text.toLowerCase().replace(/['’]/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const solution = c => phrase(c.choices[c.correct]).replace(/^(a|an|the) /u, '')

function referenceTask(c) {
  if (c.priority !== 0) return ''
  // Group alternate wordings of the same reference question.
  if (c.category === 'Born the same year') {
    if (/headline|Which event/u.test(c.question)) return 'headline'
    if (/^Which pair|^Look up births/u.test(c.question)) return 'pair'
    if (/\b(earlier|later|before|after|more recently)\b/u.test(c.question)) return 'comparison'
    if (/\bdecade\b/u.test(c.question)) return 'decade'
    if (/^\d{4}$/u.test(c.choices[c.correct])) return 'year'
    return 'peer'
  }
  if (c.category === 'Olympics' && /won (?:Olympic )?gold in/u.test(c.question)) return 'Olympics winner'
  if (/^(Who is the author|Which author published|Who wrote)/u.test(c.question)) return 'author'
  if (/^(Who had a US hit|Which act charted|Whose “)/u.test(c.question)) return 'chart artist'
  return c.question.split(' ', 2).join(' ').replace(/[0-9]+|“.+/gu, '#')
}

function variedPick(cards, ids, recent, randomInt, turn) {
  if (ids.length < 2 || !recent.length || turn <= 0) return ids[randomInt(ids.length)]
  // Use only built-in turns from this match. The existing recent IDs
  // are sufficient, so rematches and guest histories keep their format.
  const prior = recent.slice(-Math.min(15, turn)).map(id => cards[id])
  const answered = prior.map(solution)
  const mentions = answered.filter(s => s.length >= 5).map(s => ' '+s+' ')
  const visible = prior.map(c => ' '+phrase(c.question)+' '+phrase(c.fact ?? '')+' ').join('|')
  const last = prior.at(-1)
  const previous = referenceTask(last)
  const before = prior.at(-2)
  const earlier = before && before.category === last.category && referenceTask(before)
  function score(id) {
    const card = cards[id]
    const answer = solution(card)
    let penalty = 0
    if (answer && answered.includes(answer)) penalty += 12
    if (answer.length >= 5 && visible.includes(' '+answer+' ')) penalty += 6
    if ((previous || earlier) && card.category === last.category) {
      const task = referenceTask(card)
      if (task && task === previous) penalty += 4
      else if (task && task === earlier) penalty += 1
    }
    const question = ' '+phrase(card.question)+' '
    if (mentions.some(word => question.includes(word))) penalty += 3
    // Repeated titles or names such as Home Alone and Michael Jordan
    // can connect two clues even when the answers differ.
    if (card.priority) {
      const names = card.question.slice(card.question.indexOf(' ')+1).match(/[A-Z][a-z]+(?: [A-Z][a-z]+)+/gu)
      if (names?.some(name => visible.includes(' '+name.toLowerCase()+' '))) penalty += 2
    }
    return penalty
  }
  // Inspect every small pool, breaking ties at random. For a large
  // pool, accept the first clean draw in at most twelve random tries.
  let best = Infinity, pool = []
  const small = ids.length <= 12
  for (let i=0; i<(small ? ids.length : 12); i++) {
    const id = small ? ids[i] : ids[randomInt(ids.length)]
    const value = score(id)
    if (!small && !value) return id
    if (value < best) { best = value; pool = [id] }
    else if (value === best) pool.push(id)
  }
  return pool[randomInt(pool.length)]
}
