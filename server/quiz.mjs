// Fixed levels are strict filters. In a mix, open with an accessible win,
// give the room a breather between tougher picks and save one for the end.
export const difficulties = ['easy', 'medium', 'hard']
const wave = ['easy','medium','easy','medium','hard']
export function selectedDifficulty(room) {
  return room.settings?.[room.game]?.difficulty ?? 'mixed'
}

function targetLevel(room, offset = 0) {
  const fixed = selectedDifficulty(room)
  if (fixed !== 'mixed') return fixed
  const length = room.lengths?.[room.game] ?? (room.game === 'vault' ? 6 : 7)
  const index = Math.max(0, (room.round ?? 1) - 1) + offset
  // Count only built-in turns. Alternating with a custom pack should
  // still give the group the same arc as a shorter built-in game.
  const turns = room.game === 'quiz' && room.customPacks?.quiz?.mode === 'mix' && room.quizTurns
  const last = (turns ? turns.length : length) - 1
  const turn = turns ? turns.indexOf(index + 1) : index % length
  if (turn <= 0) return 'easy'
  if (turn === last) return 'hard'
  if (turn === last - 1) return 'medium'
  return wave[turn % wave.length]
}

// Index once. Each cell has one topic, one difficulty and one editorial
// priority. The cache is disposable (a Worker can rebuild it on a cold read).
export function quizIndex(cards, groups, randomInt) {
  const cells = []
  const cellFor = new Uint16Array(cards.length)
  const byTopic = groups.map(({name,indexes}, topic) => {
    const buckets = []
    for (const level of difficulties) {
      for (const priority of [2,1,0]) {
        const ids = indexes.filter(id => cards[id].difficulty === level && cards[id].priority === priority)
        if (!ids.length) continue
        const slot = cells.length
        for (const id of ids) cellFor[id] = slot
        const cell = {slot, name, topic, level, priority, ids}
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
    const topics = groups.map(({name}, topic) => {
      const levels = {easy:{size:0,fresh:0},medium:{size:0,fresh:0},hard:{size:0,fresh:0}}
      const summary = {name,size:0,fresh:0,levels}
      for (const {level,slot,ids} of byTopic[topic]) {
        levels[level].size += ids.length
        levels[level].fresh += counts[slot]
        if (difficulty !== 'mixed' && difficulty !== level) continue
        summary.size += ids.length
        summary.fresh += counts[slot]
      }
      size += summary.size
      fresh += summary.fresh
      return summary
    })
    return {size,fresh,topics}
  }

  const forLevel = (room) => {
    const level = selectedDifficulty(room)
    return level === 'mixed' ? cells : cells.filter(cell => cell.level === level)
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

  // First fulfill the requested difficulty, then favor conversational
  // questions and rotate categories. Never trade away an unseen card for
  // a repeat. A nearly exhausted mix can use the remaining levels.
  function pickCell(options, target, recent) {
    const exact = options.filter(cell => cell.level === target)
    if (exact.length) options = exact
    const topics = recent.map(id => cells[cellFor[id]].topic)
    const varied = options.filter(cell => cell.topic !== topics.at(-1))
    if (varied.length) options = varied
    let best = 0
    for (const cell of options) best = Math.max(best, cell.priority)
    options = options.filter(cell => cell.priority === best)
    let oldest = Infinity
    for (const cell of options) oldest = Math.min(oldest, topics.lastIndexOf(cell.topic))
    const pool = options.filter(cell => topics.lastIndexOf(cell.topic) === oldest)
    return pool[randomInt(pool.length)]
  }

  // Prefer a cell with at least one card nobody has seen. If every
  // host-fresh card overlaps a guest's history, fall back to comparing
  // guest counts across the full pool. Custom packs also need that path.
  function freshPool(room, names, previous) {
    if (room.customPacks?.[room.game]) return
    const counts = supply(previous)
    const choices = matching(forLevel(room), names).filter(cell => counts[cell.slot])
    if (!choices.length) return
    const guests = guestCounts(room)
    const available = guests ? choices.filter(cell =>
      cell.ids.some(id => !previous.draws[id] && !guests[id])) : choices
    if (!available.length) return
    const { ids } = pickCell(available, targetLevel(room), previous.recent)
    return guests ? ids.filter(id => !guests[id]) : ids
  }

  function pick(room, candidates, recent, fast, offset) {
    let ids = candidates
    if (!fast && candidates.length > 1) {
      ids = guestCandidates(room, ids)
      const slots = new Set()
      for (const id of ids) slots.add(cellFor[id])
      const cell = pickCell([...slots].map(slot => cells[slot]), targetLevel(room, offset), recent)
      ids = ids.filter(id => cellFor[id] === cell.slot)
    }
    // A streak of “France” or “the 1990s” as the right answer feels like
    // a repeat, even if the questions are different. Prefer other answers
    // within this same category, level and history tier when possible.
    if (ids.length > 1 && recent.length) {
      const answer = id => cards[id].choices[cards[id].correct]
      const used = new Set(recent.slice(-5).map(answer))
      const different = ids.filter(id => !used.has(answer(id)))
      if (different.length) ids = different
    }
    return ids[randomInt(ids.length)]
  }
  return {browse, pool, freshPool, pick, remember}
}
