import { quizIndex, selectedDifficulty } from './quiz.mjs'
import { wordRanks } from './replayHints.mjs'
import { promptGames, wordHistoryLength } from '../shared/replayHints.mjs'
import { gradedQuiz } from './decks/graded-quiz.mjs'
import { partyMore } from './decks/party-more.mjs'
import { partyMix } from './decks/party-mix.mjs'
import { pictureQuiz } from './decks/picture-quiz.mjs'
import { partyTrivia } from './decks/party-trivia.mjs'
import { partyNight } from './decks/party-night.mjs'
import { family } from './decks/family.mjs'
import { geographic } from './decks/geographic.mjs'
import { oddButTrue } from './decks/odd-but-true.mjs'
import { moreWords, wordTopics as drawingTopics } from './decks/sketch.mjs'
import { moodCards } from './decks/mood.mjs'
import { liftTrip, trips } from './decks/lift.mjs'
import { rinks } from './decks/bank.mjs'
import { callbackActions } from './decks/callback.mjs'
import { links } from './decks/links.mjs'
import { brainWords } from './decks/brain.mjs'
import { receipts } from './decks/receipts.mjs'
import { potatoCards, varyPotato } from './decks/potato.mjs'
import { cases } from './decks/alibi.mjs'
import { mysteryLots, realLots } from './decks/auction.mjs'
import { storyCards, varyStory } from './decks/story.mjs'
import { lots } from './decks/lots.mjs'
import { bidLimit } from '../shared/bids.mjs'
import { parcels } from './decks/parcel.mjs'
import { decodeDraws } from '../shared/quiz-codec.mjs'
import { extraImposterWords } from './decks/imposter-extra.mjs'
import { imposterPairs } from './decks/imposter-pairs.mjs'
import { sceneCards } from './decks/imposter-scenes.mjs'
import { newSecrets, newPairs } from './decks/secrets.mjs'
import { games } from '../shared/games.mjs'
import { isFamilyTopic } from '../shared/family.mjs'
import { promptKey } from '../shared/guestCards.mjs'
import { flipAdult, friendGames, questionKey, socialKey } from '../shared/custom.mjs'
import { stalls } from '../shared/market.mjs'
import { scenes as mosaicScenes } from '../shared/mosaic.mjs'
import { pictures } from '../shared/plot.mjs'
import { belongings } from '../shared/shelf.mjs'
import { tales } from '../shared/tales.mjs'
import { polls } from './decks/poll.mjs'
import { tracks } from './decks/intro.mjs'
import { photoExtras, photoPrompts } from './decks/photo.mjs'
import { soundPrompts } from './decks/soundbooth.mjs'
import { scenes as dubScenes } from '../shared/dub.mjs'
import { rankings } from './rankings.mjs'
import { rankingsExtra } from './decks/rank-extra.mjs'
import { wordTopics } from './crosswords.mjs'
import { circuitWords } from './decks/circuit.mjs'
import { edits } from './decks/edits.mjs'
import { spotlight } from './decks/spotlight.mjs'
import { cities } from './decks/atlas.mjs'
import { famousCities, obscureCities } from './decks/city-levels.mjs'
import { isWidelyKnown } from './decks/identity-levels.mjs'
import { identityKey } from '../shared/identityGuess.mjs'
import { socialIndex } from './social.mjs'
import { jobs } from './decks/jobs.mjs'
import { trainCases } from './decks/train.mjs'
import { exhibits } from './decks/museum.mjs'
import { moments } from './decks/moments.mjs'
import { partyDescribe, partyMime } from './decks/party-cards.mjs'
import { describeTopics } from './decks/describe-more.mjs'
import { mimeTopics } from './decks/mime-more.mjs'
import { relayScenes, relayTopics } from './decks/relay-scenes.mjs'
import { setlist } from './decks/setlist.mjs'
import {instruments,mixes,mixSeconds,pause} from '../shared/music.mjs'
import { likely, trivia, words } from './content.mjs'
import { identities } from './decks/identities.mjs'
import { screenIdentities } from './decks/identity-screen.mjs'
import { historyIdentities } from './decks/identity-history.mjs'
import { stageIdentities } from './decks/identity-stage.mjs'
import { moreIdentities as recognizableIdentities } from './decks/recognizable.mjs'
import { partyIdentities } from './decks/identity-party.mjs'
import { extraIdentities } from './decks/identity-extra.mjs'
import { expandedQuiz } from './decks/expanded.mjs'
import { nbaExtra } from './decks/nba-extra.mjs'
import { historyTrivia } from './decks/history-extra.mjs'
import { scienceTrivia } from './decks/science-extra.mjs'
import { nbaTrivia } from './decks/nba.mjs'
import { moreIdentities } from './decks/identities-more.mjs'
import { legendIdentities } from './decks/identities-legends.mjs'
import { estimates, milestones } from './decks/numbers.mjs'
import { confessions, oneLiners } from './decks/party.mjs'
import { charades, describe } from './decks/perform.mjs'
import { extraMime } from './decks/mime.mjs'
import { frameTitles } from './decks/frame.mjs'
import { flipDecks } from './decks/flip.mjs'
import { extraFlip } from './decks/flip-more.mjs'
import { holidayFlip, holidayPairs, holidayQuiz, holidayTopic, holidayWords, moreHolidayQuiz } from './decks/winter-holidays.mjs'
import { holidayDescribe, holidayLikely, holidayMime, holidayPhotos, holidayPunchlines } from './decks/winter-party.mjs'
import { extraDescribe } from './decks/describe.mjs'
import { extraSpotted } from './decks/spotted.mjs'
import { extraTales } from './decks/tales.mjs'
import { dilemmas, imposterWords, likelyExtra } from './decks/social.mjs'
import { familyDilemmas, familyLikely, familyReadRoom, newPunchlines, newSync } from './decks/social-night.mjs'
import { extraTrivia } from './decks/trivia.mjs'
import { languageQuiz } from './decks/word-quiz.mjs'
import { screenQuiz } from './decks/screen-quiz.mjs'
import { puzzleQuiz } from './decks/puzzle-quiz.mjs'
import { worldFoodQuiz } from './decks/worldfood.mjs'
import { travelQuiz } from './decks/travel.mjs'
import { musicScienceQuiz } from './decks/music-science.mjs'
import { confessionsExtra, dilemmasExtra, syncExtra } from './decks/party-extra.mjs'
import { scenes, sync } from './decks/words.mjs'
import { factsEach, secondsFor } from '../shared/timing.mjs'

// Reclassify the original identities in place so their saved IDs stay valid.
function identityCategory({name, category}) {
  if (category === 'Screen') return 'Movie Celebrities'
  if (category === 'Sport') {
    if (['Lionel Messi','Cristiano Ronaldo','Pelé','Neymar','Kylian Mbappé','Diego Maradona','David Beckham','Marta'].includes(name)) return 'Football'
    if (['Michael Jordan','LeBron James','Stephen Curry','Shaquille O’Neal','Yao Ming','Magic Johnson'].includes(name)) return 'NBA'
    return 'Sports'
  }
  if (category !== 'History') return category
  if (['Neil Armstrong','Cleopatra','Tutankhamun','Florence Nightingale','Amelia Earhart','Rosa Parks','Yuri Gagarin'].includes(name)) return 'Historical Figures'
  if (['William Shakespeare','Jane Austen','Agatha Christie','Vincent van Gogh','Leonardo da Vinci','Frida Kahlo','Pablo Picasso','Claude Monet','Charles Dickens','Mark Twain','Mary Shelley','Katsushika Hokusai','Michelangelo','Rembrandt','Georgia O’Keeffe'].includes(name)) return 'Writers & Artists'
  return 'Scientists & Inventors'
}

// Keep the order stable when adding cards. A saved history contains indexes
// into these arrays, never future prompts, answers or player credentials.
const originals = [...trivia, ...extraTrivia, ...languageQuiz, ...screenQuiz, ...puzzleQuiz,
  ...worldFoodQuiz, ...travelQuiz, ...musicScienceQuiz, ...nbaTrivia, ...nbaExtra, ...scienceTrivia, ...historyTrivia]
const flipTopics = {
  celebrities: 'Celebrities', movies: 'Movies', animals: 'Animals', sports: 'Sports',
  voices: 'Voices & accents', actions: 'Actions', things: 'Objects', afterdark: flipAdult,
}
export const decks = {
  quiz: gradedQuiz(originals, expandedQuiz, [...partyTrivia, ...partyNight, ...family, ...geographic, ...oddButTrue, ...holidayQuiz, ...partyMore, ...moreHolidayQuiz, ...partyMix, ...pictureQuiz]),
  likely: [...likely, ...likelyExtra, ...holidayLikely, ...familyLikely],
  draw: [...words, ...moreWords],
  // Append both modes together to preserve saved indexes in either deck.
  imposter: [...imposterWords, ...extraImposterWords, ...imposterPairs, ...newSecrets, ...newPairs,
    ...holidayWords, ...holidayPairs, ...sceneCards],
  identity: [
    ...[...identities, ...moreIdentities].map(card => ({...card, category:identityCategory(card)})),
    ...screenIdentities, ...historyIdentities, ...stageIdentities, ...recognizableIdentities,
    ...legendIdentities, ...partyIdentities, ...extraIdentities,
  ],
  estimate: estimates,
  dilemma: [...dilemmas, ...dilemmasExtra, ...familyDilemmas],
  timeline: milestones,
  readroom: [...confessions, ...confessionsExtra, ...familyReadRoom],
  punchline: [...oneLiners, ...holidayPunchlines, ...newPunchlines],
  mime: [...charades, ...extraMime, ...holidayMime, ...partyMime],
  flip: [
    ...Object.entries(flipTopics).flatMap(([key, category]) => flipDecks[key].map(word => ({ word, category }))),
    ...holidayFlip.map(word => ({ word, category: holidayTopic })),
    ...extraFlip.flatMap(([category, words]) => words.map(word => ({ word, category }))),
  ],
  describe: [...describe, ...extraDescribe, ...holidayDescribe, ...partyDescribe],
  echo: [...describe, ...extraDescribe, ...holidayDescribe, ...partyDescribe].map(([word]) => word),
  frame: frameTitles,
  sync: [...sync, ...syncExtra, ...newSync],
  relay: [...scenes, ...relayScenes],
  market: stalls,
  circuit: circuitWords,
  edit: edits,
  mix: mixes,
  spotlight,
  mood: moodCards,
  lift: trips,
  bank: rinks,
  callback: callbackActions,
  link: links,
  brain: brainWords,
  receipt: receipts,
  potato: potatoCards,
  alibi: cases,
  auction: [...mysteryLots, ...realLots],
  story: storyCards,
  bid: lots,
  parcel: parcels,
  atlas: cities,
  jobs,
  train: trainCases,
  mosaic: mosaicScenes,
  museum: exhibits,
  spotted: [...moments, ...extraSpotted],
  setlist,
  plot: pictures,
  bill: pictures,
  picture: belongings,
  shelf: belongings,
  lens: belongings,
  shop: belongings,
  tales: [...tales, ...extraTales],
  rank: [...rankings, ...rankingsExtra],
  poll: polls,
  intro: tracks,
  photo: [...photoPrompts, ...holidayPhotos, ...photoExtras],
  soundbooth: soundPrompts,
  dub: dubScenes,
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
const socialKeys = new Map(friendGames.map(game => [game, decks[game].map(card => socialKey(game, card))]))
const social = new Map(['likely', 'readroom', 'sync', 'dilemma', 'punchline', 'photo', 'soundbooth']
  .map(game => [game, socialIndex(game, decks[game])]))
const promptTopics = {
  draw: drawingTopics, mime: mimeTopics, describe: describeTopics, relay: relayTopics,
  flip: decks.flip.map(card => card.category),
}

// Built-in, custom and guest decks can all contain the same answer. Do
// the normalization once, not for thousands of cards on every tap.
export const stageKey = word => promptKey(word) || word.toLowerCase()
const stageKeys = {
  mime: decks.mime.map(stageKey),
  describe: decks.describe.map(([word]) => stageKey(word)),
  flip: decks.flip.map(({ word }) => stageKey(word)),
}
const identityNames = decks.identity.map(({ name, aliases }) => [name, ...aliases].map(identityKey))
export function turnWords(turn) {
  const played = new Set(turn?.marks?.map(mark => stageKey(mark.word)))
  if (turn?.lastWord) played.add(stageKey(turn.lastWord))
  return played
}

const topical = new Set(['quiz', 'imposter', 'identity', 'atlas', 'spotted', 'setlist', 'tales', 'rank', 'intro', 'mood',
  'brain', 'auction', 'potato', 'receipt', ...Object.keys(promptTopics)])
// Older decks include both "vacuum" and "vacuum cleaner", or "mitten"
// and "mittens". Keep the slots in saved decks, skip the second copy.
const retired = (game, index) => index === 474 && (game === 'describe' || game === 'echo') ||
  game === 'draw' && index === 748
const topics = new Map()
const general = 'General knowledge'
for (const name of topical) {
  const values = promptTopics[name] ?? decks[name].map(card => card.category ?? card.topic ?? general)
  const groups = new Map()
  values.forEach((topic, index) => {
    if (retired(name, index)) return
    if (!groups.has(topic)) groups.set(topic, [])
    groups.get(topic).push(index)
  })
  topics.set(name, [...groups.keys()].sort().map(topic => ({name: topic, indexes: groups.get(topic)})))
}

// These games have a standard mix plus holiday cards, with any newer cards
// after them. The holiday cards are a topic of their own, and never turn up
// in the usual mix.
const newer = {
  likely: familyLikely, punchline: newPunchlines,
  photo: photoExtras,
  mime: partyMime, describe: partyDescribe, echo: partyDescribe,
}
const seasonal = new Map(Object.entries({
  likely: holidayLikely, punchline: holidayPunchlines, photo: holidayPhotos,
  mime: holidayMime, describe: holidayDescribe, echo: holidayDescribe,
}).map(([name, cards]) => {
  const end = decks[name].length - (newer[name]?.length ?? 0)
  return [name, new Set(cards.map((_, i) => end - cards.length + i))]
}))
for (const [name, indexes] of seasonal) {
  topics.set(name, [...(topics.get(name) ?? []), { name: holidayTopic, indexes: [...indexes] }])
}

const defaultPools = Object.fromEntries(Object.entries(decks).map(([game, cards]) =>
  [game, cards.map((_, index) => index).filter(index => !retired(game, index) && !seasonal.get(game)?.has(index))]))

// Share the host's original card IDs across family and standard rooms.
// Only individually approved what-ifs from the first Most Likely set join
// the dedicated family prompts. New additions cannot opt themselves in.
const familyVotes = new Map(Object.entries({
  likely: new Set(familyLikely), readroom: new Set(familyReadRoom), dilemma: new Set(familyDilemmas),
}).map(([game, approved]) => {
  const indexes = defaultPools[game].filter(i => approved.has(decks[game][i]))
  if (game === 'likely') indexes.push(0,5,6,8,9,12,19,20,21,25,31,34,35,38,40,42,46,49,51,55,
    60,67,71,74,78,82,88,91,97,98,116,123,124,127,131,144,145,146,151,152)
  return [game, indexes]
}))

const sceneStarts = decks.relay.map(scene => scene.toLowerCase().replace(/^(?:an?|the|two|three|tiny|giant) /, '').split(' ')[0])

// Break ties between equally fresh cards. Spread the topics across the
// artist's three options or a whole relay, even in a two-topic mix.
function varyPrompts(game, labels, choices, recent, batch) {
  const sample = game === 'relay' ? batch : recent.slice(-2)
  const used = new Set([...sample].map(id => labels[id]))
  if (used.size) {
    const varied = choices.filter(id => !used.has(labels[id]))
    if (varied.length) choices = varied
    else if (game !== 'relay' && used.size > 1) {
      const other = choices.filter(id => labels[id] !== labels[recent.at(-1)])
      if (other.length) choices = other
    }
  }
  if (game === 'relay' && batch.size) {
    // Even in a pet-only game, try to give each chain a different lead.
    const leads = new Set([...batch].map(id => sceneStarts[id]))
    const varied = choices.filter(id => !leads.has(sceneStarts[id]))
    if (varied.length) choices = varied
  }
  return choices
}

// Trivia Rush and Bank It share a question history, while each title
// keeps its own category preferences, pace and round count.
export const deckKey = game => game === 'vault' ? 'quiz' : game

function validIds(seen, size) {
  if (!Array.isArray(seen) || seen.length > size) return false
  let last = -1
  for (const id of seen) {
    if (!Number.isInteger(id) || id <= last || id >= size) return false
    last = id
  }
  return true
}

export const validQuizIds = seen => validIds(seen, decks.quiz.length)
export const validDrawIds = seen => validIds(seen, decks.draw.length)
export const validWordIds = (game, seen) => promptGames.includes(game) && validIds(seen, decks[game].length)

export function validTopics(game, values) {
  const available = topics.get(deckKey(game)) ?? []
  return Array.isArray(values) && values.length <= available.length &&
    (game !== 'spotted' || values.length === 1) &&
    [...values].every(value => available.some(t => t.name === value))
}

// A turn in a fast game can use many cards. Allow roughly six seconds
// per guess at the chosen pace. This only guides a random category, never
// limits the turn or changes a category the host selected.
function expectedCards(room, rounds) {
  const { game } = room
  if (game === 'quiz') return room.quizTurns?.length ?? rounds
  if (game === 'identity') return rounds * room.players.length
  if (game === 'relay') return room.players.length
  if (!stageKeys[game]) return rounds
  const seconds = secondsFor(game, room.settings?.[game]?.pace, undefined, 0, room.players.length)
  const perTurn = Math.ceil(seconds / 6)
  const custom = room.customPacks?.[game]
  const fromPack = custom?.mode === 'mix' ? Math.min(Math.floor(perTurn / 2), custom.cards.length) : 0
  return rounds * (perTurn - fromPack)
}

// Resolve once, after the roster is final. A rematch draws a new category,
// while reconnects, later rounds and the remote all see the same choice.
export function chooseCategory(room, rounds) {
  room.activeCategory = undefined
  const {game} = room
  if (game === 'intro' && room.playlist) return
  if (!room.settings?.[game]?.randomCategory || room.customPacks?.[game]?.mode === 'only') return
  const available = browseDeck(room).topics.filter(topic => (game !== 'flip' || topic.name !== flipAdult) &&
    (!seasonal.has(game) || topic.name !== holidayTopic))
  const needed = expectedCards(room, rounds)
  let choices = available.filter(topic => topic.fresh >= needed)
  if (!choices.length && stageKeys[game]) {
    const most = Math.max(...available.map(topic => topic.fresh))
    if (most) choices = available.filter(topic => topic.fresh >= most * .8)
  }
  if (!choices.length) choices = available.filter(topic => topic.fresh > 0)
  if (!choices.length) choices = available.filter(topic => topic.size >= needed)
  if (!choices.length) choices = available
  const previous = room.lastCategory?.[game]
  if (choices.length > 1) choices = choices.filter(topic => topic.name !== previous)
  if (deckKey(game) === 'quiz') choices = quiz.randomTopics(room, choices, needed)
  room.activeCategory = choices[randomInt(choices.length)].name
  room.lastCategory = {...room.lastCategory, [game]: room.activeCategory}
}

export function selectedTopics(room) {
  if (room.family && familyVotes.has(room.game)) return []
  if (room.activeCategory) return [room.activeCategory]
  return room.settings?.[room.game]?.topics ?? (room.game === 'spotted' ? ['At a party'] : [])
}

const familyGroups = new Map(Array.from(topics, ([key, groups]) =>
  [key, groups.filter(({name}) => isFamilyTopic(key, name))]))
const groupsFor = (room, key) => (room.family ? familyGroups : topics).get(key)
const quiz = quizIndex(decks.quiz, topics.get('quiz'), randomInt)

export function browseDeck(room) {
  const game = deckKey(room.game)
  if (!decks[game]) return
  if (game === 'quiz') return quiz.browse(room)
  const hits = room.history?.[game]?.draws ?? []
  const count = indexes => ({
    size: indexes.length,
    fresh: indexes.reduce((sum, i) => sum + Number(!hits[i]), 0),
  })
  const groups = groupsFor(room, game)
  const all = room.family ? familyVotes.get(game) ?? groups?.flatMap(group => group.indexes) ?? defaultPools[game] : defaultPools[game]
  const describe = select => ({
    ...count(select(all)),
    topics: (groups ?? []).map(topic => ({
      name: topic.name, ...count(select(topic.indexes)),
    })),
  })
  if (game !== 'imposter') return describe(indexes => indexes)
  // Settings can preview a different mode without changing the live room.
  const paired = !!room.settings?.imposter?.closeWords
  const supply = mode => describe(indexes => imposterPool(indexes, mode))
  return { ...supply(paired), alternate: supply(!paired) }
}

function imposterPool(indexes, paired) {
  /** @type {{ word: string, other?: string }[]} */
  const cards = decks.imposter
  return indexes.filter(index => !!cards[index].other === paired)
}

function pool(room) {
  const selected = selectedTopics(room)
  const key = deckKey(room.game)
  if (room.family && familyVotes.has(key)) return familyVotes.get(key)
  if (key === 'quiz') {
    if (!room.family && !selected.length && ['mixed','adaptive'].includes(selectedDifficulty(room))) return defaultPools.quiz
    return quiz.pool(room, selected)
  }
  let indexes = defaultPools[key]
  if ((room.family || selected?.length) && topics.has(key)) {
    const choices = groupsFor(room, key).filter(topic => !selected?.length || selected.includes(topic.name))
    if (room.family || choices.length) indexes = choices.flatMap(topic => topic.indexes)
  }
  // An empty selection means the default mix. The adult deck is opt-in
  // even when other categories run out of fresh prompts.
  if (key === 'flip' && !selected.includes(flipAdult)) {
    return indexes.filter(index => decks.flip[index].category !== flipAdult)
  }
  return key === 'imposter' ? imposterPool(indexes, !!room.settings?.imposter?.closeWords) : indexes
}

// A replacement must stay within the chosen categories and still leave
// enough different questions to finish the game. Stop at the first spare.
export function hasSpareQuestion(room, remaining) {
  if (room.customPacks?.[room.game]?.mode === 'only') return false
  const used = new Set(room.questionsThisGame)
  let count = 0
  for (const id of pool(room)) {
    const key = quizKeys[id]
    if (used.has(key)) continue
    if (++count > remaining) return true
    used.add(key)
  }
  return false
}

function freshDeck(cards) {
  return { draws: Array(cards.length).fill(0), recent: [] }
}

export function cleanHistory(raw) {
  const history = {}
  for (const [game, cards] of Object.entries(decks)) {
    let prior = raw?.[game]
    if (prior?.packed !== undefined) {
      prior = {draws: decodeDraws(prior.packed, cards.length), recent: prior.recent}
    }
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
  if (social.has(game)) return 48
  const rounds = Math.max(12, ...(games[game]?.lengths ?? []))
  // A full story shows two opening pictures and three choices per
  // narrator. Keep all of them blocked, including losing choices.
  if (game === 'plot') return 2 + 3 * 12
  if (game === 'bid') return 3 * Math.max(...games.bid.lengths)
  if (game === 'parcel') return 3 * Math.max(...games.parcel.lengths)
  if (game === 'bill') return 6 * 6
  if (game === 'cross') return 9
  if (game === 'picture') return 60
  if (game === 'draw' || game === 'relay') return 72
  if (game === 'echo') return 36
  if (game === 'shelf') return 9 * 5
  if (game === 'lens') return 25
  if (game === 'shop') return 4 * 12
  if (game === 'tales') return 3 * 12
  if (promptGames.includes(game)) return wordHistoryLength[game]
  if (game === 'timeline') return 32
  if (game === 'brain') return 24
  if (game === 'potato') return 120
  if (game === 'story') return 78
  if (game === 'alibi' || game === 'auction') return 24
  if (game === 'receipt') return 30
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
  const previous = room.history?.[game] ?? freshDeck(cards)
  const widen = game === 'quiz' && !room.activeCategory && room.settings?.[room.game]?.widen === true && selectedTopics(room).length > 0
  const quick = game === 'quiz' && count === 1 && !filter && quiz.freshPool(room, selectedTopics(room), previous, widen)
  const selected = quick || pool(room)
  // A custom question can match a built-in that still looks fresh in the
  // host's history. Exclude it from both pools before checking for repeats.
  const played = game === 'quiz' ? new Set(room.questionsThisGame) : null
  // A submitted word can also exist in the built-in deck. Do not give
  // that copy to the author, even as one of the artist's draft choices.
  const actor = room.guestDeck?.game === game &&
    (room.performance?.stealer ?? room.performance?.performer ?? room.order?.[room.round - 1])
  const authored = actor && new Set(room.guestDeck.entries.filter(entry => entry.owner === actor).map(entry => promptKey(entry.word)))
  const seen = stageKeys[game] && room.performance && turnWords(room.performance)
  const eligible = i => !played?.has(quizKeys[i]) && (!filter || filter(cards[i])) &&
    (!seen?.size || !seen.has(stageKeys[game][i])) &&
    (!authored?.size || !authored.has(stageKeys[game]?.[i] ?? promptKey(cards[i].word ?? cards[i])))
  let choices = filter || played?.size || authored?.size || seen?.size ? selected.filter(eligible) : selected
  const keys = socialKeys.get(game)
  if (keys && !room.family && (room.friendCards?.[game] || room.customPacks?.[game])) {
    // Reserve copies of guest prompts until their turn. In a small seasonal
    // category an oversized pack can cover the entire deck, so already
    // played cards and pending guests take precedence over upcoming customs.
    const blocked = new Set(room.questionsThisGame)
    for (const {text} of room.friendCards?.[game] ?? []) blocked.add(socialKey(game, text))
    const candidates = choices.filter(i => !blocked.has(keys[i]))
    const pack = room.customPacks?.[game]
    const reserved = new Set(pack?.cards.map(card => socialKey(game, card)))
    const available = candidates.filter(i => !reserved.has(keys[i]))
    choices = available.length ? available : candidates
  }
  if (stageKeys[game] && !choices.length) return []
  const draws = previous.draws.slice()
  const recent = previous.recent.slice()
  if (game === 'lift' && recent.length) {
    // Different prices on the same floor still feel like the same ride.
    const venues = new Set(recent.slice(-9).map(i => cards[i].hotel))
    const rate = cards[recent.at(-1)].rate
    const fresh = choices.filter(i => !venues.has(cards[i].hotel) && cards[i].rate !== rate)
    if (fresh.length) choices = fresh
  }
  if (game === 'bank') {
    // Start with a normal shot. Every third rink counting back from the
    // finale offers a star route, even when an older host has played all
    // the original rinks and the new ones have the lowest play count.
    const total = room.lengths?.bank ?? games.bank.rounds
    const round = room.round ?? 1
    const star = round > 1 && (total - round) % 3 === 0
    const matching = choices.filter(i => !!cards[i].star === star)
    // A new pin or mirror of the same course still feels like a repeat.
    // Block the whole layout before looking at its four play counts.
    const seen = new Set(recent.map(i => cards[i].name))
    const fresh = matching.filter(i => !seen.has(cards[i].name))
    const opening = round === 1 && fresh.filter(i => cards[i].level === 0)
    if (opening && opening.length) choices = opening
    else if (fresh.length) choices = fresh
    else if (matching.length) choices = matching
  }
  // Either cue can stay on screen longer than the recent history.
  // Exclude both displayed prompts before drawing a replacement.
  if (game === 'setlist' && room.card?.cues) {
    choices = choices.filter(i => !room.card.cues.includes(cards[i].prompt))
  }
  if (widen && !quick) {
    const unseen = quiz.widerPool(room, selectedTopics(room), previous, eligible)
    if (unseen.length) choices = unseen
  }
  // Blocking all but one card in a small category forces the same
  // sequence forever. Keep a short cooldown between games, and exclude
  // the current match separately so a reshuffle cannot repeat a round.
  const flexible = game === 'quiz' || game === 'intro' || !!promptTopics[game] || game === 'potato' || game === 'identity' ||
    (seasonal.has(game) && selectedTopics(room).length > 0)
  // Picture uses up to 60 distinct pieces in one game. Preserve every
  // current piece, but only half the pool between games to vary the order.
  // An Odd Receipt category can be as short as a single match. Let the
  // oldest half back in between matches to avoid a predictable cycle.
  const cooldown = game === 'picture' ? Math.max(30, room.round * count - 1) :
    game === 'receipt' ? Math.min(historyLength(game), Math.max((room.round ?? 1)-1, Math.floor(choices.length/2))) :
    historyLength(game)
  const within = Math.min(cooldown, flexible ? Math.floor(choices.length / 2) : choices.length - 1)
  // A full six-round table can use 72 identities. Keep those cards out of
  // this match even if the category runs out of fresh names midway. The
  // roster retains departed seats, so this also covers larger early rounds.
  const priorRounds = (room.round ?? 1) - 1
  const dealt = game === 'identity' ? priorRounds * (room.players?.length ?? count) : game === 'intro' ? priorRounds : 0
  const thisMatch = dealt > 0 ? new Set(recent.slice(-dealt)) : undefined
  // A close-up board is seen all at once. Hold back the entire previous
  // set until the new board is full, even when the deck wraps mid-deal.
  const previousBoard = game === 'lens' ? new Set(recent) : undefined
  // The first card of each story is the opener. Track it separately when
  // seats change. For an old history, use the current table size as a guide.
  const starters = game === 'story' ? room.recentStoryStarts ??
    recent.filter((_, j) => (recent.length-j) % count === 0).slice(-8) : undefined
  const offered = game === 'draw' && room.sketchOffers ? new Set(room.sketchOffers) : undefined
  const picked = []
  const thisDeal = new Set()
  const rank = wordRanks(room, cards)
  for (let i = 0; i < count; i++) {
    const unique = choices.filter(index => !thisDeal.has(index) && !thisMatch?.has(index))
    const candidates = unique.length ? unique : choices
    const blocked = previousBoard ?? new Set(within ? recent.slice(-within) : [])
    const available = candidates.filter(index => !blocked.has(index))
    let poolNow = available.length ? available : candidates
    if (game === 'identity' && thisDeal.size) {
      // Different people may share an accepted answer, such as "Hamilton"
      // for Alexander and Lewis. A friend's card shouldn't solve yours.
      const seen = new Set([...thisDeal].flatMap(index => identityNames[index]))
      const distinct = poolNow.filter(index => !identityNames[index].some(name => seen.has(name)))
      if (distinct.length) poolNow = distinct
    }
    let fewest = Infinity
    for (const option of poolNow) fewest = Math.min(fewest, draws[option] ?? 0)
    let leastUsed = poolNow.filter(index => (draws[index] ?? 0) === fewest)
    if (offered?.size && leastUsed.length > 1) {
      // A rejected drawing option is still fresh. Prefer a different
      // suggestion for the next few artists when the deck allows it.
      const unseen = leastUsed.filter(index => !offered.has(index))
      if (unseen.length) leastUsed = unseen
    }
    if (game === 'potato') leastUsed = varyPotato(leastUsed, recent)
    if (recent.length && (game === 'receipt' || game === 'brain' || game === 'auction')) {
      // Vary the kind of challenge without sacrificing unseen answers.
      const field = game === 'receipt' ? 'source' : 'category'
      const previous = new Set(recent.slice(game === 'auction' ? -1 : -2).map(i => cards[i][field]))
      const varied = leastUsed.filter(i => !previous.has(cards[i][field]))
      if (varied.length) leastUsed = varied
      if (game === 'auction') {
        const seen = new Set(recent.slice(-5).map(i => cards[i].source))
        const fresh = leastUsed.filter(i => !seen.has(cards[i].source))
        if (fresh.length) leastUsed = fresh
      }
    }
    if (game === 'dub' && recent.length) {
      // Change the scenery and prop together. Honor the most recent
      // scene first as the supply of equally fresh takes runs low.
      for (const prior of recent.slice(-4).reverse()) {
        const { set, prop } = cards[prior].dub
        const fresh = leastUsed.filter(i => cards[i].dub.set !== set && cards[i].dub.prop !== prop)
        if (fresh.length) leastUsed = fresh
      }
    }
    if (game === 'link' && recent.length) {
      // Any run of 26 authored boards has no repeated place, even across
      // the end. Start at random and move one board at a time. After a
      // complete cycle, start a new run clear of the last ten boards.
      const last = recent.at(-1)
      const next = (last + 1) % cards.length
      if (leastUsed.includes(next) && draws[next] < draws[last]) leastUsed = [next]
      else {
        const seen = new Set(recent.slice(-10).flatMap(i => cards[i]))
        const fresh = leastUsed.filter(i => {
          for (let j = 0; j < 10; j++) {
            if (cards[(i+j)%cards.length].some(place => seen.has(place))) return false
          }
          return true
        })
        if (fresh.length) leastUsed = fresh
      }
    }
    if (game === 'bid') {
      // If a collection has as many items as there are sales left, use
      // one now. Otherwise the last sale could have two identical icons.
      const remaining = new Map()
      for (const j of leastUsed) {
        const key = cards[j].icon
        remaining.set(key, (remaining.get(key) ?? 0) + 1)
      }
      const sales = Math.ceil(leastUsed.length / 3)
      const urgent = leastUsed.filter(j => remaining.get(cards[j].icon) >= sales)
      const icons = new Set(recent.slice(-9).map(i => cards[i].icon))
      const newIcons = leastUsed.filter(i => !icons.has(cards[i].icon))
      const distinct = leastUsed.filter(i => !picked.some(lot => lot.icon === cards[i].icon))
      if (urgent.length) leastUsed = urgent
      else if (newIcons.length) leastUsed = newIcons
      else if (distinct.length) leastUsed = distinct
    }
    if (game === 'bank') {
      // Prefer open shots first, saving the trickier banks for later.
      const total = room.lengths?.bank ?? games.bank.rounds
      const level = Math.floor(((room.round ?? 1) - 1) * 3 / total)
      const tier = leastUsed.filter(i => cards[i].level === level)
      if (tier.length) leastUsed = tier
    }
    if (game === 'identity' && !selectedTopics(room).length) {
      const known = leastUsed.filter(i => isWidelyKnown(cards[i]))
      if (known.length) leastUsed = known
    }
    if (game === 'atlas') {
      // Mostly deal cities that people can roughly place, with a harder
      // one every third round. The rest wait until those run out.
      const level = i => famousCities.has(cards[i].name) ? 'famous' : obscureCities.has(cards[i].name) ? 'obscure' : 'known'
      const order = (room.round ?? 1) % 3 ? ['famous', 'known'] : ['known', 'famous']
      const tier = order.map(name => leastUsed.filter(i => level(i) === name)).find(found => found.length)
      if (tier) leastUsed = tier
    }
    const vary = social.get(game)
    if (vary) leastUsed = vary(leastUsed, recent, room.round ?? 1)
    if (game === 'imposter') {
      // Some pair labels also appear in Classic. Avoid repeating either
      // side after a mode switch without passing over the last unseen card.
      const labels = index => [cards[index].word, cards[index].other].filter(Boolean).map(s => s.toLowerCase())
      const seen = new Set(recent.flatMap(labels))
      const fresh = leastUsed.filter(i => !labels(i).some(word => seen.has(word)))
      if (fresh.length) leastUsed = fresh
    }
    if (game === 'intro') {
      // Prefer a new composer, but never let that force a repeated tune.
      const artist = i => cards[i]?.credit.split(' · ')[0]
      const last = recent.slice(-2).map(artist)
      const other = leastUsed.filter(i => !last.includes(artist(i)))
      if (other.length) leastUsed = other
    }
    if (rank && leastUsed.length > 1) {
      let best = Infinity
      for (const id of leastUsed) best = Math.min(best, rank[id])
      leastUsed = leastUsed.filter(id => rank[id] === best)
    }
    if (game === 'identity' && picked.length && selectedTopics(room).length !== 1) {
      const categories = new Set(picked.map(person => person.category))
      const varied = leastUsed.filter(i => !categories.has(cards[i].category))
      if (varied.length) leastUsed = varied
    }
    const labels = game === 'echo' ? describeTopics : promptTopics[game]
    if (labels && leastUsed.length > 1) leastUsed = varyPrompts(game, labels, leastUsed, recent, thisDeal)
    if (starters) leastUsed = varyStory(leastUsed, starters, picked[0])
    const index = game === 'quiz' ? quiz.pick(room, leastUsed, recent, quick, i) : leastUsed[randomInt(leastUsed.length)]
    if (starters && !i) room.recentStoryStarts = [...starters, index].slice(-8)
    if (room.phase === 'play' && promptGames.includes(game)) (room.wordCards ??= []).push(index)
    draws[index] = (draws[index] ?? 0) + 1
    thisDeal.add(index)
    recent.push(index)
    picked.push(cards[index])
  }
  const updated = { draws, recent: recent.slice(-historyLength(game)) }
  if (game === 'quiz') quiz.remember(previous, updated, thisDeal)
  room.history = { ...room.history, [game]: updated }
  return picked
}

export function deal(room) {
  // Finishing a custom-only pack ends this turn. Never deal an unrequested built-in.
  if (stageKeys[room.game] && room.customPacks?.[room.game]?.mode === 'only') return
  // Everyone contributes one fact at the start; each fact becomes one turn.
  if (room.game === 'whosaid') {
    if (room.round > 1) return { stage: 'vote' }
    const writers = room.players.filter(p => p.token !== null).length
    return { stage: 'write', factsEach: factsEach(writers), seconds: {} }
  }
  if (room.game === 'identity') {
    const active = room.players.filter(p => p.token !== null)
    const cards = take(room, active.length)
    return { identities: Object.fromEntries(active.map((p, i) => [p.id, cards[i]])) }
  }
  if (room.game === 'bid') {
    const prices = [[7,11,15],[8,10,15],[6,11,16],[7,10,16],[8,11,14],[6,12,15]]
    const range = prices[randomInt(prices.length)]
    const values = shuffle(range)
    const pairs = shuffle([[0,1],[0,2],[1,2]]).map(([a,b]) => values[a] > values[b] ? [a,b] : [b,a])
    const crew = shuffle(room.players.filter(p => p.token !== null))
    const tips = Object.fromEntries(crew.map((p,i) => [p.id,pairs[i % 3]]))
    const count = crew.filter(p => !!(p.socket || p.connected)).length
    return { items:take(room,3), copies:bidLimit(count), range, values, tips }
  }
  if (room.game === 'timeline') return shuffle(take(room, 4))
  if (room.game === 'lift') {
    const [trip] = take(room, 1)
    const players = room.players.filter(p => p.token !== null).length
    const final = room.round === (room.lengths?.lift ?? games.lift.rounds)
    if (room.round === 1) return liftTrip(trip, players, final)
    // Give everyone one plain ride, then shuffle the three incentives
    // in sets without repeating one across a batch or match boundary.
    const last = room.liftOffers ?? []
    const block = last.slice(-Math.max(1, (room.round - 2) % 3))
    const offers = ['solo', 'full', 'crowd'].filter(kind => !block.includes(kind))
    const offer = offers[randomInt(offers.length)]
    room.liftOffers = [...last, offer].slice(-2)
    return liftTrip(trip, players, final, offer)
  }

  const [card] = take(room, 1)
  if (stageKeys[room.game] && card === undefined) return
  if (room.game === 'spotlight'||room.game === 'mood') return { ...card, featured:room.order[room.round - 1] }
  if (room.game === 'jobs') return {
    stage:'pitch', featured:room.order[room.round - 1], choices:shuffle(card), correct:randomInt(card.length),
  }
  if (room.game === 'mix') {
    const unlockAt=Date.now()+Math.round(1000*(mixSeconds(card)+pause+1.6))
    // Favor parts that haven't dropped out recently, without a predictable
    // four-round rotation. Never ask for the same part twice in a row.
    const recent = room.recentParts ?? []
    const choices = instruments.flatMap((_,i) => i === recent.at(-1) ? [] : recent.includes(i) ? [i] : [i,i,i])
    const missing = choices[randomInt(choices.length)]
    room.recentParts = [...recent, missing].slice(-4)
    return {track:card,missing,unlockAt}
  }
  if (room.game === 'mime') return { word: card }
  if (room.game === 'describe') return { word: card[0], avoid: card.slice(1) }
  if (room.game === 'sync') return { prompt: card, matches: [] }
  if (room.game === 'readroom') return { stage: 'raise', prompt: card }
  if (room.game === 'museum') return { ...card, stage: 'write', prompt: card.name }
  if (['punchline','photo','soundbooth'].includes(room.game)) return { stage: 'write', prompt: card }
  if (deckKey(room.game) === 'quiz') {
    const order = shuffle(card.choices.map((_, i) => i))
    return { ...card, quizCard:room.history.quiz.recent.at(-1),
      choices: order.map(i => card.choices[i]), correct: order.indexOf(card.correct) }
  }
  if (room.game === 'imposter') return imposterDeal(room, card)
  return card
}

export function imposterDeal(room, card) {
  const active = room.players.filter(p => p.token !== null && (p.socket || p.connected))
  const speakers = shuffle((active.length ? active : room.players).map(p => p.id))
  // Include both partners in the rotation. Even last round's pair keeps
  // a chance, so a previous role can never be used as a guaranteed alibi.
  const recent = room.imposterRoles ?? []
  const tickets = speakers.flatMap(id => {
    const last = recent.findIndex(group => group.includes(id))
    return Array([1, 3, 6][last] ?? Math.max(8, speakers.length)).fill(id)
  })
  const imposter = tickets[randomInt(tickets.length)]
  const clue = { category: card.category, word: card.word, speakers, imposter, stage: 'clues' }
  if (room.settings?.imposter?.closeWords) {
    const swap = randomInt(2)
    clue.word = swap ? card.other : card.word
    clue.other = swap ? card.word : card.other
  } else if (room.settings?.imposter?.duo && speakers.length >= 6) {
    const partners = tickets.filter(id => id !== imposter)
    clue.accomplice = partners[randomInt(partners.length)]
  }
  room.imposterRoles = [[imposter, clue.accomplice].filter(Boolean), ...recent.slice(0, 2)]
  return clue
}
