import { shuffle, take } from './deal.mjs'
import { phraseKey, sameWord } from './guessing.mjs'
import { check, cleanText } from './validation.mjs'

// No Echo. Everyone but the guesser writes a one-word clue. Clues that
// match cancel out, and the guesser works with whatever survives.
const pairsFrom = 8
const clueLimit = 20
const here = player => player.token !== null
const turnCount = players => Math.ceil(players / (players >= pairsFrom ? 2 : 1))

// A departed player's turn drops out. A pair plays on with one guesser.
function openTurns({ echo, players, round }) {
  const present = id => players.some(p => p.id === id && here(p))
  return echo.turns.filter((turn, index) => index < round || turn.some(present))
}

export function echoRounds(room, waiting) {
  return room.echo ? Math.max(1, openTurns(room).length) : turnCount(waiting)
}

export function echoDeal(room) {
  if (room.round === 1) {
    const ids = shuffle(room.players.map(p => p.id))
    const size = ids.length >= pairsFrom ? 2 : 1
    room.echo = { turns: Array.from({ length: turnCount(ids.length) }, (_, i) => ids.slice(i * size, (i + 1) * size)) }
  } else room.echo = { turns: openTurns({ ...room, round: room.round - 1 }) }
  const [word] = take(room, 1)
  const guessers = room.echo.turns[room.round - 1].filter(id => room.players.some(p => p.id === id && here(p)))
  return { stage: 'write', word, guessers }
}

const guessing = ({ card }, player) => card.guessers.includes(player.id)

export function echoEligible(room, player) {
  return here(player) && guessing(room, player) === (room.card.stage === 'solve')
}

// Nobody is left to read the clues or guess.
export function echoStranded({ card, players }) {
  return !players.some(p => here(p) && card.guessers.includes(p.id))
}

// Boat and boats are the same idea. Accents, case and hyphens don't count.
// Berry and cookie both end in y here, to match berries and cookies.
function clueKey(text) {
  const key = phraseKey(text)
  const plural = key.length > 3 && /[^s]s$/.test(key)
  const one = !plural ? key : key.slice(0, /(?:x|z|ch|sh|ss)es$/.test(key) ? -2 : -1)
  return one.replace(/ie$/, 'y')
}

// Ice gives away iceberg, but a sea isn't part of a seal. Short words turn
// up by chance inside longer ones, like the owl in bowl.
function givesAway(text, word) {
  const [clue, name] = [phraseKey(text), phraseKey(word)]
  if (clueKey(text) === clueKey(word)) return true
  if (name.length > 3 ? clue.includes(name) : clue.startsWith(name)) return true
  if (clue.length > 3) return name.includes(clue)
  return clue.length === 3 && name.length > 5 && (name.startsWith(clue) || name.endsWith(clue))
}

function checkClue({ card }, value) {
  const text = cleanText(value, clueLimit)
  check(phraseKey(text) && !/\s/.test(text), `Write one word of up to ${clueLimit} characters.`)
  check(!givesAway(text, card.word), 'That’s part of the word. Try another clue.')
  return text
}

export function echoAnswer(room, player, value) {
  const { card } = room
  check(here(player) && guessing(room, player) === (card.stage === 'solve'),
    card.stage === 'solve' ? 'Only the guesser can answer now.' : 'You’re guessing this one. Wait for the clues.')
  if (card.stage === 'write') {
    player.answer = checkClue(room, value)
    return
  }
  // An empty answer is a pass.
  const guess = cleanText(value, 40)
  check(value === '' || guess, 'Enter a guess of up to 40 characters.')
  player.answer = guess
}

export function openClues(room) {
  const { card, players } = room
  const groups = new Map()
  for (const { id, answer } of players) {
    if (answer === undefined) continue
    const key = clueKey(answer)
    groups.set(key, [...groups.get(key) ?? [], { by: id, text: answer }])
  }
  const sets = [...groups.values()]
  room.card = {
    ...card, stage: 'solve',
    clues: shuffle(sets.filter(set => set.length === 1).flat()),
    echoes: sets.filter(set => set.length > 1).map(set => ({ text: set[0].text, by: set.map(clue => clue.by) })),
  }
  return sets.length > 0 && !echoStranded(room)
}

const solvers = ({ card, players }) => players.filter(p =>
  card.guessers.includes(p.id) && typeof p.answer === 'string' && sameWord(p.answer, card.word))

export function echoScore(room) {
  const { card, players } = room
  if (card.stage !== 'solve') return
  const solved = solvers(room)
  // Somebody who left before guessing doesn't cost the writers anything.
  const asked = players.filter(p => card.guessers.includes(p.id) && (here(p) || p.answer !== undefined))
  const share = Math.round(200 * solved.length / Math.max(1, asked.length))
  for (const p of players) {
    if (solved.includes(p)) p.gain += 300
    else if (card.clues.some(clue => clue.by === p.id)) p.gain += share
  }
}

export function echoView(room, seat, reveal) {
  const { card, players } = room
  const { stage, guessers, clues = [], echoes = [], word } = card
  const writer = players.includes(seat) && !guessers.includes(seat.id)
  const echo = { guessers, clues: clues.map(({ text, by }) => reveal ? { text, by } : { text }) }
  const lost = echoes.reduce((sum, { by }) => sum + by.length, 0)
  return {
    prompt: '', stage,
    ...(seat.answer !== undefined ? { answer: seat.answer } : {}),
    ...(reveal || writer ? { word } : {}),
    echo: {
      ...echo, lost,
      ...(echoes.some(({ by }) => by.includes(seat.id)) ? { echoed: true } : {}),
      ...(reveal ? { echoes, solved: solvers(room).map(p => p.id) } : {}),
    },
    ...(reveal ? { answers: Object.fromEntries(players.filter(p => guessers.includes(p.id) && p.answer !== undefined)
      .map(p => [p.id, p.answer])) } : {}),
  }
}
