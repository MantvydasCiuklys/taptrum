import { decks, shuffle, take } from './deal.mjs'
import { describeTopics } from './decks/describe-more.mjs'
import { holidayTopic } from './decks/winter-holidays.mjs'
import { clueKey } from '../shared/clues.mjs'
import { echoClue } from '../shared/echo.mjs'
import { alternateAnswers, solvesWord } from './guessing.mjs'
import { check, cleanText } from './validation.mjs'

// No Echo. Everyone but the guesser writes a one-word clue. Clues that
// match cancel out, and the guesser works with whatever survives.
const pairsFrom = 8
const here = player => player.token !== null
const online = player => here(player) && (player.socket || player.connected)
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
  // Keep a pair together, but let a later pair go first if neither
  // guesser is online. Returning players still get their own turn.
  const { turns } = room.echo
  const index = room.round - 1
  const active = new Set(room.players.filter(online).map(p => p.id))
  const available = turn => turn.some(id => active.has(id))
  if (!available(turns[index])) {
    const later = turns.findIndex((turn, i) => i > index && available(turn))
    if (later >= 0) [turns[index], turns[later]] = [turns[later], turns[index]]
  }
  const [word] = take(room, 1)
  const guessers = turns[index].filter(id => room.players.some(p => p.id === id && here(p)))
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

export function echoAnswer(room, player, value) {
  const { card } = room
  check(here(player) && guessing(room, player) === (card.stage === 'solve'),
    card.stage === 'solve' ? 'Only the guesser can answer now.' : 'You’re guessing this one. Wait for the clues.')
  if (card.stage === 'write') {
    const { text, error } = echoClue(value, card.word, alternateAnswers(card.word))
    check(!error, error)
    check(!solvesWord(text, card.word), 'That counts as an answer. Try a different clue.')
    player.answer = text
    return
  }
  // An empty answer is a pass.
  const guess = cleanText(value, 40)
  check(value === '' || guess, 'Enter a guess of up to 40 characters.')
  player.answer = guess
}

// The two decks share words and indexes. Off Limits gives us three
// associations for each target. Never bring back a canceled answer.
function rescueClue(word, groups) {
  const index = decks.echo.indexOf(word)
  const choices = decks.describe[index]?.slice(1) ?? []
  const also = alternateAnswers(word)
  const fresh = choices.filter(text => !groups.has(clueKey(text)) &&
    !echoClue(text, word, also).error && !solvesWord(text, word))
  const lengths = word.split(/\s+/).map(part => part.replace(/[^\p{L}\p{N}]/gu, '').length)
  if (fresh.length) return { hint: shuffle(fresh)[0], lengths }
  // A large group could have duplicated every available association.
  const category = describeTopics[index] ?? holidayTopic
  const safe = [category, ...category.split(/\s+/)].every(text => !groups.has(clueKey(text)) && !solvesWord(text, word))
  const vowels = word.match(/[aeiou]/gi)?.length ?? 0
  const hint = safe ? category : vowels + (vowels === 1 ? ' vowel' : ' vowels')
  return { hint, lengths }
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
  const clues = shuffle(sets.filter(set => set.length === 1).flat())
  room.card = {
    ...card, stage: 'solve', clues,
    ...(sets.length && !clues.length ? { rescue: rescueClue(card.word, groups) } : {}),
    echoes: sets.filter(set => set.length > 1).map(set => ({ text: set[0].text, by: set.map(clue => clue.by) })),
  }
  return sets.length > 0 && !echoStranded(room)
}

const solvers = ({ card, players }) => players.filter(p =>
  card.guessers.includes(p.id) && typeof p.answer === 'string' && solvesWord(p.answer, card.word))

export function echoScore(room) {
  const { card, players } = room
  if (card.stage !== 'solve') return
  const solved = solvers(room)
  // An absent guesser doesn't cost writers points. A submitted answer
  // still counts even if the phone disconnected afterwards.
  const asked = players.filter(p => card.guessers.includes(p.id) && (online(p) || p.answer !== undefined))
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
      ...(card.rescue ? { rescue: card.rescue } : {}),
      ...(writer && !reveal && stage === 'write' && seat.answer === undefined ? { also: alternateAnswers(word) } : {}),
      ...(echoes.some(({ by }) => by.includes(seat.id)) ? { echoed: true } : {}),
      ...(reveal ? { echoes, solved: solvers(room).map(p => p.id) } : {}),
    },
    ...(reveal ? { answers: Object.fromEntries(players.filter(p => guessers.includes(p.id) && p.answer !== undefined)
      .map(p => [p.id, p.answer])) } : {}),
  }
}
