import { wordTopics } from './crosswords.mjs'
import { tournamentCrews } from './tournament.mjs'
import { randomInt, shuffle, take } from './deal.mjs'
import { check, cleanText, InvalidAction } from './validation.mjs'

const lines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

export function customGrid(grid) {
  if (grid === null) return undefined
  check(Array.isArray(grid?.letters) && grid.letters.length === 3, 'Choose three letters.')
  check(Array.isArray(grid.categories) && grid.categories.length === 3, 'Choose three categories.')
  const letters = Array.from(grid.letters, raw => {
    const letter = typeof raw === 'string' ? raw.trim().normalize('NFC').toUpperCase().normalize('NFC') : ''
    check(/^\p{L}\p{M}*$/u.test(letter), 'Enter one letter per column.')
    return letter
  })
  check(new Set(letters).size === 3, 'Choose three different letters.')
  const categories = Array.from(grid.categories, raw => {
    const name = cleanText(raw, 24)
    check(/[^\s\p{Cf}\p{M}]/u.test(name), 'Enter a category of up to 24 characters for each row.')
    return name
  })
  check(new Set(categories.map(name => name.toUpperCase())).size === 3, 'Choose three different categories.')
  return { letters, categories }
}

function randomGrid(room) {
  const history = room.history?.cross
  const recent = new Set(history?.recent)
  const priority = shuffle(wordTopics.map((_, i) => i)).sort((a, b) =>
    Number(recent.has(a)) - Number(recent.has(b)) ||
    (history?.draws[a] ?? 0) - (history?.draws[b] ?? 0))
  const topics = priority.map(i => wordTopics[i])
  // Expand the candidate pool one topic at a time. A recent category
  // is only considered if no three fresher topics share enough letters.
  for (let k = 2; k < topics.length; k++) {
    const letters = [...new Set(topics[k].letters)]
    for (let i = 0; i < k - 1; i++) {
      const pair = letters.filter(letter => topics[i].letters.includes(letter))
      if (pair.length < 3) continue
      for (let j = i + 1; j < k; j++) {
        const shared = pair.filter(letter => topics[j].letters.includes(letter))
        if (shared.length < 3) continue
        const chosen = [topics[i], topics[j], topics[k]]
        if (new Set(chosen.map(topic => topic.name)).size !== 3) continue
        // Only the three categories that make the board enter history.
        const dealt = take(room, 3, topic => chosen.includes(topic))
        return { letters: shuffle(shared).slice(0, 3), categories: dealt.map(topic => topic.name) }
      }
    }
  }
  throw new InvalidAction('No compatible categories found.')
}

export function crossDeal(room) {
  const grid = room.settings?.cross?.wordGrid ?? randomGrid(room)
  const ids = shuffle(room.players.map(p => p.id))
  const split = Math.floor((ids.length + randomInt(2)) / 2)
  const sides = tournamentCrews(room) ?? [ids.slice(0, split), ids.slice(split)]
  const board = Array(9).fill(-1)
  return { stage: 'pick', cross: { ...grid, sides, board, team: 0, speaker: sides[0][0], judge: sides[1][0] } }
}

// Keep side membership fixed, skipping departed seats and favoring
// connected phones when handing the next turn to a teammate.
function nextMember(room, side, after) {
  const start = side.indexOf(after) + 1
  const ordered = [...side.slice(start), ...side.slice(0, start)]
    .map(id => room.players.find(p => p.id === id)).filter(p => p && p.token !== null)
  return (ordered.find(p => p.socket || p.connected) ?? ordered[0])?.id
}

function preferred(room, side, id) {
  if (room.players.some(p => p.id === id && p.token !== null && (p.socket || p.connected))) return id
  return nextMember(room, side, id) ?? id
}

// A reload preserves both roles. Only an explicit departure passes an
// unpicked turn or moves the judge's job to a teammate.
export function refreshCrossRoles(room) {
  const { cross, stage } = room.card
  const left = id => room.players.some(p => p.id === id && p.token === null)
  if (stage === 'pick' && left(cross.speaker)) return true
  if (left(cross.judge)) {
    const judge = nextMember(room, cross.sides[1 - cross.team], cross.judge)
    if (judge) room.card.cross = { ...cross, judge }
  }
  return false
}

// Return true when the word has been judged or passed. The ordinary
// deadline and the host's skip also finish the turn with an open square.
export function crossMove(room, player, { round, op, slot }) {
  check(room.game === 'cross' && room.phase === 'play' && room.round === round &&
    room.endAt > Date.now(), 'That turn has ended.')
  check(player === room.host || (player.token !== null && room.players.includes(player)), 'Join a team to play.')
  const { stage, cross } = room.card
  if (stage === 'pick') {
    check(player.id === cross.speaker, 'Only the speaker can choose a square.')
    if (op === 'pass') return true
    check(op === 'pick' && Number.isInteger(slot) && cross.board[slot] === -1, 'Choose an open square.')
    const judge = preferred(room, cross.sides[1 - cross.team], cross.judge)
    room.card = { stage: 'judge', cross: { ...cross, slot, judge } }
    room.extensions = 0
    return false
  }
  check(player.id === cross.judge || player === room.host || player.id === room.remote,
    'Only the judge or host can check the word.')
  check(op === 'accept' || op === 'pass', 'Accept the word or pass.')
  check(slot === undefined || slot === cross.slot, 'That square changed.')
  if (op === 'accept') {
    const board = [...cross.board]
    board[cross.slot] = cross.team
    room.card.cross = { ...cross, board }
  }
  return true
}

export function nextCrossTurn(room, limit) {
  const { team, sides, speaker, judge, board, slot, ...grid } = room.card.cross
  const last = { team, accepted: slot !== undefined && board[slot] === team }
  if (slot !== undefined) last.slot = slot
  const line = lines.find(([a, b, c]) => board[a] !== -1 && board[a] === board[b] && board[a] === board[c])
  const empty = sides.some(side => !room.players.some(p => p.token !== null && side.includes(p.id)))
  if (line || empty || !board.includes(-1) || room.round >= limit) {
    const scores = sides.map((_, index) => board.filter(value => value === index).length)
    // A completed line outranks any possible count on a nine-cell board.
    if (line) scores[board[line[0]]] = 10
    const winner = scores[0] === scores[1] ? -1 : scores.indexOf(Math.max(...scores))
    for (const player of room.players) player.gain = scores[sides.findIndex(side => side.includes(player.id))]
    room.card = { cross: { ...grid, sides, board, team, speaker, judge, last, winner, ...(line ? { line } : {}) } }
    return false
  }
  const next = {
    ...grid, sides, board, last, team: 1 - team,
    speaker: preferred(room, sides[1 - team], judge),
    judge: nextMember(room, sides[team], speaker),
  }
  room.card = { stage: 'pick', cross: next }
  room.round++
  room.clockRevision = 0
  room.extensions = 0
  return true
}
