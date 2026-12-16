import { games } from '../shared/games.mjs'
import { questionKey } from '../shared/custom.mjs'
import { stalls } from '../shared/market.mjs'
import { scenes as mosaicScenes } from '../shared/mosaic.mjs'
import { pictures } from '../shared/plot.mjs'
import { belongings } from '../shared/shelf.mjs'
import { tales } from '../shared/tales.mjs'
import { rankings } from './rankings.mjs'
import { wordTopics } from './crosswords.mjs'
import { circuitWords } from './decks/circuit.mjs'
import { edits } from './decks/edits.mjs'
import { spotlight } from './decks/spotlight.mjs'
import { cities } from './decks/atlas.mjs'
import { jobs } from './decks/jobs.mjs'
import { trainCases } from './decks/train.mjs'
import { exhibits } from './decks/museum.mjs'
import { moments } from './decks/moments.mjs'
import { setlist } from './decks/setlist.mjs'
import {mixes,mixSeconds,pause} from '../shared/music.mjs'
import { likely, trivia, words } from './content.mjs'
import { identities } from './decks/identities.mjs'
import { moreIdentities } from './decks/identities-more.mjs'
import { estimates, milestones } from './decks/numbers.mjs'
import { confessions, oneLiners } from './decks/party.mjs'
import { charades, describe } from './decks/perform.mjs'
import { dilemmas, imposterWords, likelyExtra } from './decks/social.mjs'
import { extraTrivia } from './decks/trivia.mjs'
import { languageQuiz } from './decks/word-quiz.mjs'
import { screenQuiz } from './decks/screen-quiz.mjs'
import { puzzleQuiz } from './decks/puzzle-quiz.mjs'
import { worldFoodQuiz } from './decks/worldfood.mjs'
import { travelQuiz } from './decks/travel.mjs'
import { musicScienceQuiz } from './decks/music-science.mjs'
import { scenes, sync } from './decks/words.mjs'

// Keep the order stable when adding cards. A saved history contains indexes
// into these arrays, never future prompts, answers or player credentials.
const decks = {
  quiz: [...trivia, ...extraTrivia, ...languageQuiz, ...screenQuiz, ...puzzleQuiz, ...worldFoodQuiz, ...travelQuiz, ...musicScienceQuiz],
  likely: [...likely, ...likelyExtra],
  draw: words,
  imposter: imposterWords,
  identity: [...identities, ...moreIdentities],
  estimate: estimates,
  dilemma: dilemmas,
  timeline: milestones,
  readroom: confessions,
  punchline: oneLiners,
  mime: charades,
  describe,
  sync,
  relay: scenes,
  market: stalls,
  circuit: circuitWords,
  edit: edits,
  mix: mixes,
  spotlight,
  atlas: cities,
  jobs,
  train: trainCases,
  mosaic: mosaicScenes,
  museum: exhibits,
  spotted: moments,
  setlist,
  plot: pictures,
  bill: pictures,
  shelf: belongings,
  lens: belongings,
  shop: belongings,
  tales,
  rank: rankings,
  cross: wordTopics,
}

export function randomInt(limit) {
  const max = 2 ** 32 - (2 ** 32 % limit)
  let n
  do n = crypto.getRandomValues(new Uint32Array(1))[0]
  while (n >= max)
  return n % limit
}

export function shuffle(items) {
  const shuffled = [...items]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    const temp = shuffled[i]
    shuffled[i] = shuffled[j]
    shuffled[j] = temp
  }
  return shuffled
}

const quizKeys = decks.quiz.map(card=>questionKey(card.question))
const topical = new Set(['quiz', 'imposter', 'identity', 'atlas', 'spotted', 'setlist', 'tales', 'rank'])
const topics = new Map()
const general = 'General knowledge'
for (const name of topical) {
  const values = decks[name].map(card => card.category ?? card.topic ?? general)
  topics.set(name, [...new Set(values)].sort().map(topic => ({
    name: topic, indexes: values.flatMap((label, index) => label === topic ? [index] : []),
  })))
}

const defaultPools = Object.fromEntries(Object.entries(decks).map(([game, cards]) =>
  [game, cards.map((_, index) => index)]))

// Trivia Rush and Bank It share a question history, while each title
// keeps its own category preferences, pace and round count.
export const deckKey = game => game === 'vault' ? 'quiz' : game

export function validQuizIds(seen) {
  if (!Array.isArray(seen) || seen.length > 1000) return false
  let last = -1
  for (const id of seen) {
    if (!Number.isInteger(id) || id <= last || id >= decks.quiz.length) return false
    last = id
  }
  return true
}

// Only break ties within the host's least-used candidates. These counts
// exist for one draw and never enter host history or the public deck view.
function preferFreshQuiz(room, candidates) {
  if (candidates.length < 2) return candidates
  let counts
  for (const player of room.players ?? []) {
    if (!player.seenQuiz?.length || player.resting || player.token === null ||
        player.id === room.host?.playerId || !(player.socket || player.connected)) continue
    counts ??= new Uint8Array(decks.quiz.length)
    for (const id of player.seenQuiz) counts[id]++
  }
  if (!counts) return candidates
  let fewest = Infinity
  for (const id of candidates) fewest = Math.min(fewest, counts[id])
  return candidates.filter(id => counts[id] === fewest)
}

export function validTopics(game, values) {
  const available = topics.get(deckKey(game)) ?? []
  return Array.isArray(values) && values.length <= available.length &&
    (game !== 'spotted' || values.length === 1) &&
    [...values].every(value => available.some(t => t.name === value))
}

export function selectedTopics(room) {
  return room.settings?.[room.game]?.topics ?? (room.game === 'spotted' ? ['At a party'] : [])
}

export function browseDeck(room) {
  const game = deckKey(room.game)
  if (!decks[game]) return
  const hits = room.history?.[game]?.draws ?? []
  const count = indexes => ({
    size: indexes.length,
    fresh: indexes.reduce((sum, i) => sum + Number(!hits[i]), 0),
  })
  return {
    ...count(defaultPools[game]),
    topics: (topics.get(game) ?? []).map(topic => ({
      name: topic.name, ...count(topic.indexes),
    })),
  }
}

function pool(room) {
  const selected = selectedTopics(room)
  const key = deckKey(room.game)
  if (selected?.length && topics.has(key)) {
    const choices = topics.get(key).filter(topic => selected.includes(topic.name))
    if (choices.length) return choices.flatMap(topic => topic.indexes)
  }
  return defaultPools[key]
}

function freshDeck(cards) {
  return { draws: Array(cards.length).fill(0), recent: [] }
}

export function cleanHistory(raw) {
  const history = {}
  for (const [game, cards] of Object.entries(decks)) {
    const prior = raw?.[game]
    const legacy = Array.isArray(prior)
    if (!legacy && !(Array.isArray(prior?.draws) && Array.isArray(prior?.recent))) continue
    const saved = freshDeck(cards)
    if (!legacy) {
      for (const [i, hits] of prior.draws.slice(0, cards.length).entries()) {
        if (Number.isSafeInteger(hits) && hits > 0) saved.draws[i] = Math.min(1_000_000, hits)
      }
    }
    const recent = legacy ? prior : prior.recent
    for (const i of recent.slice(-2 * cards.length)) {
      if (!Number.isInteger(i) || i < 0 || i >= cards.length) continue
      if (legacy) saved.draws[i]++
      saved.recent.push(i)
    }
    saved.recent = saved.recent.slice(-historyLength(game))
    history[game] = saved
  }
  return history
}

function historyLength(game) {
  const rounds = Math.max(12, ...(games[game]?.lengths ?? []))
  // A full story shows two opening pictures and three choices per
  // narrator. Keep all of them blocked, including losing choices.
  if (game === 'plot') return 2 + 3 * 12
  if (game === 'bill') return 6 * 6
  if (game === 'cross') return 9
  if (game === 'shelf') return 9 * 5
  if (game === 'lens') return 25
  if (game === 'shop') return 4 * 12
  if (game === 'tales') return 3 * 12
  if (game === 'identity') return 72
  if (game === 'timeline') return 32
  if (game === 'circuit') return 54
  if (game === 'mime' || game === 'describe') return Math.floor(decks[game].length / 2)
  return rounds
}

// Prefer unseen cards in the selected topics. If they run out, a quiz can
// draw unseen questions elsewhere too. Once a full deck has been played,
// exclude recent cards *before* counting uses. Otherwise a new expansion
// could repeat every round while it catches up with an older deck.
export function take(room, count, filter) {
  const game = deckKey(room.game)
  const cards = decks[game]
  const selected = pool(room)
  // A custom question can match a built-in that still looks fresh in the
  // host's history. Exclude it from both pools before checking for repeats.
  const played = game === 'quiz' ? new Set(room.questionsThisGame) : null
  const eligible = i => !played?.has(quizKeys[i]) && (!filter || filter(cards[i]))
  let choices = filter || played?.size ? selected.filter(eligible) : selected
  const previous = room.history?.[game] ?? freshDeck(cards)
  const draws = previous.draws.slice()
  const recent = previous.recent.slice()
  // Either cue can stay on screen longer than the recent history.
  // Exclude both displayed prompts before drawing a replacement.
  if (game === 'setlist' && room.card?.cues) {
    choices = choices.filter(i => !room.card.cues.includes(cards[i].prompt))
  }
  if (game === 'quiz' && selected.length < cards.length &&
    room.settings?.[room.game]?.widen !== false && choices.every(index => draws[index])) {
    const unseen = defaultPools.quiz.filter(index => !draws[index] && eligible(index))
    if (unseen.length) choices = unseen
  }
  const within = Math.min(historyLength(game), choices.length - 1)
  // A close-up board is seen all at once. Hold back the entire previous
  // set until the new board is full, even when the deck wraps mid-deal.
  const previousBoard = game === 'lens' ? new Set(recent) : undefined
  const picked = []
  const thisDeal = new Set()
  for (let i = 0; i < count; i++) {
    const unique = choices.filter(index => !thisDeal.has(index))
    const candidates = unique.length ? unique : choices
    const blocked = previousBoard ?? new Set(within ? recent.slice(-within) : [])
    const available = candidates.filter(index => !blocked.has(index))
    const poolNow = available.length ? available : candidates
    let fewest = Infinity
    for (const option of poolNow) fewest = Math.min(fewest, draws[option] ?? 0)
    const leastUsed = poolNow.filter(index => (draws[index] ?? 0) === fewest)
    const next = game === 'quiz' ? preferFreshQuiz(room, leastUsed) : leastUsed
    const index = next[randomInt(next.length)]
    draws[index] = (draws[index] ?? 0) + 1
    thisDeal.add(index)
    recent.push(index)
    picked.push(cards[index])
  }
  room.history = { ...room.history, [game]: { draws, recent: recent.slice(-historyLength(game)) } }
  return picked
}

export function deal(room) {
  // Everyone contributes one fact at the start; each fact becomes one turn.
  if (room.game === 'whosaid') return { stage: room.round === 1 ? 'write' : 'vote' }
  if (room.game === 'identity') {
    const cards = take(room, room.players.length)
    return { identities: Object.fromEntries(room.players.map((p, i) => [p.id, cards[i]])) }
  }
  if (room.game === 'timeline') return shuffle(take(room, 4))

  const [card] = take(room, 1)
  if (room.game === 'spotlight') return { ...card, featured:room.order[room.round - 1] }
  if (room.game === 'jobs') return {
    stage:'pitch', featured:room.order[room.round - 1], choices:shuffle(card), correct:randomInt(card.length),
  }
  if (room.game === 'mix') {
    const unlockAt=Date.now()+Math.round(1000*(mixSeconds(card)+pause+1.6))
    return {track:card,missing:randomInt(4),unlockAt}
  }
  if (room.game === 'mime') return { word: card }
  if (room.game === 'describe') return { word: card[0], avoid: card.slice(1) }
  if (room.game === 'sync') return { prompt: card, matches: [] }
  if (room.game === 'readroom') return { stage: 'raise', prompt: card }
  if (room.game === 'museum') return { ...card, stage: 'write', prompt: card.name }
  if (room.game === 'punchline') return { stage: 'write', prompt: card }
  if (deckKey(room.game) === 'quiz') {
    const order = shuffle(card.choices.map((_, i) => i))
    return { ...card, quizCard:room.history.quiz.recent.at(-1),
      choices: order.map(i => card.choices[i]), correct: order.indexOf(card.correct) }
  }
  if (room.game === 'imposter') {
    const active = room.players.filter(p => p.socket || p.connected)
    const speakers = shuffle((active.length ? active : room.players).map(p => p.id))
    const imposter = speakers[randomInt(speakers.length)]
    return { ...card, speakers, imposter, stage: 'clues' }
  }
  return card
}
