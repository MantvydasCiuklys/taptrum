import { games } from '../shared/games.mjs'
import { customGames, customLimits, friendGames, matchingQuizCards, questionKey, socialKey, twoOptions } from '../shared/custom.mjs'
import { imposterDeal, randomInt, shuffle, stageKey, take, turnWords } from './deal.mjs'
import { check, cleanText } from './validation.mjs'

export function controller(room, seat) {
  return seat && (seat === room.host || (seat.id === room.remote && room.players.includes(seat)))
}

function text(value, limit, field) {
  const cleaned = cleanText(typeof value === 'string' ? value.replace(/\s+/gu, ' ') : '', limit)
  check(/[^\p{Cf}\p{Mn}\s]/u.test(cleaned), `${field} needs 1–${limit} characters.`)
  return cleaned
}

// Rebuild each card from just the fields the game uses. Never persist client
// metadata, authors' names, answer histories or an uploaded object verbatim.
export function cleanCard(game, input, index) {
  const field = index === undefined ? 'Your card' : 'Card ' + (index + 1)
  const limit = customLimits[game]
  if (game === 'quiz') {
    const question = text(input?.question, limit, field + ' question')
    check(Array.isArray(input.choices) && input.choices.length === 4, field + ' needs four answers.')
    const choices = Array.from(input.choices, value => text(value, customLimits.choice, field + ' answer'))
    check(new Set(choices.map(c => c.toLowerCase())).size === 4, field + ' needs four different answers.')
    const { correct } = input
    check(Number.isInteger(correct) && correct >= 0 && correct < 4, field + ' needs a correct answer.')
    return { question, choices, correct }
  }
  if (game === 'imposter') {
    const word = text(input?.word, limit, field + ' word')
    const category = text(input?.category, customLimits.hint, field + ' hint')
    if (input.other !== undefined) {
      const other = text(input.other, limit, field + ' second word')
      check(other.toLowerCase() !== word.toLowerCase(), field + ' needs two different words.')
      return { word, category, other }
    }
    return { word, category }
  }
  const prompt = text(input, limit, field)
  if (game === 'draw') check(/[\p{L}\p{N}]/u.test(prompt), field + ' needs a letter or number to guess.')
  if (game === 'dilemma') check(twoOptions(prompt), field + ' needs two different options.')
  return prompt
}

export const cardKey = card => typeof card === 'string' ? card.toLowerCase() :
  card.question !== undefined ? questionKey(card.question) : card.word.toLowerCase()

export function configureCustom(room, action, seat = room.host, paired = room.settings?.imposter?.closeWords) {
  check(!room.family, 'Family mode uses the included cards.')
  check(room.phase === 'lobby' && controller(room, seat), 'Only the host or remote can edit cards in the lobby.')
  const { game } = room
  check(customGames.includes(game), 'This game doesn’t support custom cards.')
  if (action.mode === 'off') {
    delete room.customPacks?.[game]
    return
  }
  check(action.mode === 'only' || action.mode === 'mix', 'Choose custom cards only or mix them in.')
  check(Array.isArray(action.cards) && action.cards.length >= 1 && action.cards.length <= customLimits.cards,
    `Add between 1 and ${customLimits.cards} cards.`)
  /** @type {any[]} */
  const cards = Array.from(action.cards, (card, i) => cleanCard(game, card, i))
  if (game === 'imposter' && paired) {
    check(cards.every(card => card.other), 'Add a second word to every card or choose Classic.')
  }
  const key = friendGames.includes(game) ? card => socialKey(game, card) : cardKey
  const keys = cards.map(key)
  check(new Set(keys).size === cards.length, 'Give every card a different prompt.')

  // Editing or reordering a pack preserves its unfinished cycle. A different
  // controller replacing the pack starts with a clean slate.
  const old = room.customPacks?.[game]
  const own = old?.owner === seat.id ? old : undefined
  const used = own && game === 'quiz' ? matchingQuizCards(own.cards, own.used, cards) :
    (own?.used ?? []).map(i => keys.indexOf(key(own.cards[i]))).filter(i => i >= 0)
  room.customPacks ??= {}
  room.customPacks[game] = {
    owner: seat.id, mode: action.mode, cards, used,
    builtinNext: action.mode === 'mix' && !!own?.builtinNext,
    ...(own?.progressId && own.mode === action.mode && JSON.stringify(own.cards) === JSON.stringify(cards)
      ? { progressId: own.progressId, progressStep: own.progressStep } : {}),
  }
}

// Only an explicit launch from this device's saved packs brings a cursor
// to a fresh room. In-room edits use the server's own list of played cards.
export function resumeQuizPack(room, progress) {
  const pack = room.customPacks?.quiz
  const { id, used, builtinNext } = progress ?? {}
  check(room.game === 'quiz' && !room.family && pack && typeof id === 'string' && /^[0-9a-f]{32}$/.test(id) &&
    Array.isArray(used) && used.length < pack.cards.length && used.length === new Set(used).size &&
    used.every(i => Number.isInteger(i) && i >= 0 && i < pack.cards.length) && typeof builtinNext === 'boolean',
  'This saved progress is unavailable. Start the pack from the beginning.')
  pack.progressId = id
  pack.progressStep = 0
  pack.used = [...used]
  pack.builtinNext = pack.mode === 'mix' && builtinNext
}

export function customView(room, seat) {
  if (room.family) return {}
  const pack = room.customPacks?.[room.game]
  if (!pack) return {}
  const custom = { mode: pack.mode, count: pack.cards.length }
  if (room.game === 'imposter') custom.paired = pack.cards.every(card => !!card.other)
  if (room.game === 'quiz' && controller(room, seat)) {
    custom.remaining = pack.cards.length - pack.used.length
    custom.builtinNext = pack.builtinNext
    if (pack.owner === seat.id) {
      // During play only the creator can save progress. Leave the current
      // card's position out of the payload. Their browser can recognize
      // the displayed question without receiving any extra clue.
      if (room.phase === 'play' && pack.progressId && room.card?.quizCard == null && pack.used.length &&
          pack.cards[pack.used.at(-1)].question === room.card?.question) {
        custom.used = pack.used.slice(0, -1)
        custom.pending = true
      } else if (room.phase === 'lobby' || pack.progressId) custom.used = pack.used
      if (pack.progressId) {
        custom.progressId = pack.progressId
        custom.progressStep = pack.progressStep
      }
    }
  }
  if (room.phase === 'lobby' && controller(room, seat) && pack.owner === seat.id) {
    custom.cards = pack.cards
  }
  return { custom }
}

// Choose the length before the first deal. A custom-only rematch can
// finish the last few questions without quietly recycling older ones.
// Mixed packs switch to the built-in deck once every custom card is used.
// A Custom only pack whose questions have all been asked.
export const quizSpent = ({ customPacks }) => customPacks?.quiz?.mode === 'only' && customPacks.quiz.used.length >= customPacks.quiz.cards.length

// The host's seat goes by the same id whoever sits in it, and packs can hold
// answers. Leave them with the person who wrote them.
export function keepPacks(room, former, heir) {
  for (const pack of Object.values(room.customPacks ?? {})) {
    pack.owner = pack.owner === room.host.id ? former : pack.owner === heir ? room.host.id : pack.owner
  }
}

export function beginQuiz(room, restart) {
  const pack = room.customPacks?.quiz
  room.quizTurns = undefined
  if (!pack) return
  if (restart) {
    pack.used = []
    pack.builtinNext = false
  }
  const left = pack.cards.length - pack.used.length
  const rounds = room.lengths?.quiz ?? games.quiz.rounds
  if (pack.mode === 'mix') {
    // Precompute built-in round numbers before the custom cursor moves.
    const start = pack.builtinNext ? 2 : 1
    const custom = new Set(Array.from({length:left}, (_, i) => start + i * 2))
    room.quizTurns = Array.from({length:rounds}, (_, i) => i + 1).filter(round => !custom.has(round))
  } else {
    check(left > 0, 'Every question has been played. Choose Replay pack to start over.')
    room.customRounds = Math.min(rounds, left)
  }
}

function draw(pack, batch, exclude) {
  if (pack.mode === 'mix') {
    pack.builtinNext = !pack.builtinNext
    if (!pack.builtinNext) return
  }
  const previous = pack.used.at(-1)
  if (pack.used.length === pack.cards.length) pack.used = []
  const unused = pack.cards.map((_, i) => i).filter(i => !pack.used.includes(i) && !exclude?.(pack.cards[i]))
  if(!unused.length)return
  const fresh = unused.filter(i => i !== previous && !batch?.has(i))
  const choices = fresh.length ? fresh : unused.filter(i => i !== previous)
  const index = choices.length ? choices[randomInt(choices.length)] : unused[0]
  pack.used.push(index)
  batch?.add(index)
  return pack.cards[index]
}

export function takeCustom(room) {
  if (room.family) return
  const pack = room.customPacks?.[room.game]
  if (!pack) return
  if (room.game === 'quiz' && pack.used.length === pack.cards.length) return
  let exclude
  if (room.game === 'quiz') {
    // Within one room a late state (or a cached tab) must not roll the
    // cursor back. The step keeps increasing even after a reshuffle.
    if (pack.progressId) pack.progressStep = (pack.progressStep ?? 0) + 1
    const seen = new Set(room.questionsThisGame)
    exclude = card => seen.has(cardKey(card))
  }
  if (friendGames.includes(room.game)) {
    const seen = new Set(room.questionsThisGame)
    if (pack.mode === 'mix') {
      // Give an overlap to its guest author. A short pack never has to
      // repeat within a mixed game because we can keep using built-ins.
      for (const {text} of room.friendCards?.[room.game] ?? []) seen.add(socialKey(room.game, text))
    }
    if (pack.mode === 'mix' || seen.size < pack.cards.length) {
      exclude = card => seen.has(socialKey(room.game, card))
    }
  }
  if (room.game === 'flip' || room.game === 'mime') {
    const seen = turnWords(room.performance)
    if (pack.mode === 'only' && seen.size >= pack.cards.length) return
    exclude = card => seen.has(stageKey(card))
  }
  let card = draw(pack, undefined, exclude)
  // An older saved room can contain two spellings of the same prompt.
  // Even in that case a custom-only pack must never fall back to built-ins.
  if (card === undefined && pack.mode === 'only' && friendGames.includes(room.game)) card = draw(pack)
  if (card !== undefined) return dealCustom(room, card)
}

// Turn a written card into the round its game expects.
export function dealCustom(room, card) {
  switch (room.game) {
    case 'quiz': {
      const order = shuffle([0, 1, 2, 3])
      return {
        question: card.question, category: 'Custom trivia',
        choices: order.map(i => card.choices[i]), correct: order.indexOf(card.correct),
      }
    }
    case 'imposter': return imposterDeal(room, card)
    case 'sync': return { prompt: card, matches: [] }
    case 'readroom': return { stage: 'raise', prompt: card }
    case 'dilemma': return twoOptions(card)
    case 'photo':
    case 'punchline': return { prompt: card, stage: 'write' }
    case 'mime': return { word: card }
    case 'flip': return { word: card, category: 'Custom' }
    default: return card
  }
}

// Keep built-in relay draws in one batch so their normal uniqueness and
// history rules still apply. Custom cards stay outside browser deck history.
export function customScenes(room, count) {
  const pack = room.customPacks?.relay
  if (!pack) return take(room, count)
  const batch = new Set()
  const scenes = Array.from({ length: count }, () => draw(pack, batch))
  const needed = scenes.filter(scene => scene === undefined).length
  if (!needed) return scenes
  const custom = new Set(scenes.filter(Boolean).map(stageKey))
  const builtins = take(room, needed, scene => !custom.has(stageKey(scene)))
  return scenes.map(scene => scene ?? builtins.shift())
}
