import { instruments, styleFor } from '../shared/music.mjs'
import { customLimits } from '../shared/custom.mjs'
import { clueOrder } from '../shared/imposter.mjs'
import { liftPayout } from '../shared/lift.mjs'
import { sellLots, validBid } from '../shared/bids.mjs'
import { results as shotResults, validShot } from '../shared/bank.mjs'
import { moodPoints } from '../shared/mood.mjs'
import { estimatePoints } from '../shared/estimate.mjs'
import { flipPlayer } from './flip.mjs'
import { sketchAdvice } from './sketch.mjs'
import { controller } from './custom.mjs'
import { nextTurnIndex } from './pacing.mjs'
import { canJudge, finishDebate, playoffView, scorePlayoff } from './social-rounds.mjs'
export { identityView } from './identity.mjs'
import { dubBallot, setEffect } from './dub.mjs'
import { shuffle } from './deal.mjs'
import { phraseKey, sameAnswer, sameIdea, solvesWord } from './guessing.mjs'
import { check, cleanText } from './validation.mjs'

// Rules for the games too small to need a module of their own. Views return
// what a seat may see, submit functions validate one answer, and scores run
// once at the reveal. registry.mjs connects them to their games.
const choice = (value, size) => Number.isInteger(value) && value >= 0 && value < size

export function drawView(room, seat, reveal) {
  const { card, drawer, guesses } = room
  const mine = drawer === seat.id
  const shown = room.phase === 'reveal'
  if (card?.stage === 'chooseWord') return {
    prompt: '', stage: card.stage, drawer, guesses, ...(mine ? { drawWords: card.options } : {}),
  }
  return {
    prompt: '', drawer, guesses, ...sketchAdvice(room, seat),
    ...(reveal || mine ? { word: card } : {}),
    ...(shown ? { posterOK: room.posterOK === true } : {}),
    ...(shown && mine && room.strokes.length ? { cameoOK: !!room.cameoOK } : {}),
  }
}

function turnTotals({ performance: { performer, solved, marks } }) {
  return { prompt: '', performer, solved, passed: marks.length - solved, turnIndex: marks.length + 1 }
}

// In groups of four or more, the next player normally keeps the buzzer.
// Pick once per card so reconnecting never exposes one word to two refs.
export function refereeFor(room) {
  const { game, order, players, performance, round } = room
  if (game !== 'describe') return
  const here = id => players.some(p => p.id === id && p.token !== null)
  const online = id => players.some(p => p.id === id && p.token !== null && (p.socket || p.connected))
  if (players.filter(p => p.token !== null).length < 4) return
  const next = [...order.slice(round), ...order.slice(0, round)].filter(id => id !== performance.performer && here(id))
  return next.find(online) ?? next[0]
}

export function performView(room, seat, reveal) {
  const { card, performance } = room
  const { referee } = performance
  const totals = { ...turnTotals(room), ...(referee ? { referee } : {}) }
  if (reveal) return { ...totals, performance: performance.marks, performanceFinished: performance.finished }
  if (seat.id !== performance.performer && seat.id !== referee) return totals
  return { ...totals, word: card.word, ...(card.avoid ? { avoid: card.avoid } : {}),
    ...(seat.id === performance.performer ? { lastMark: performance.marks.at(-1) } : {}) }
}

export function flipView(room, seat, reveal) {
  const { card, performance } = room
  const { finished, marks } = performance
  const flip = { step: card.stage ?? 'live', next: room.order[nextTurnIndex(room)], finished, best: performance.best }
  const totals = turnTotals(room)
  if (room.flipTeams) flip.teams = room.flipTeams
  if (performance.stealer) {
    flip.stealer = performance.stealer
    if (!reveal) {
      totals.performer = performance.stealer
      totals.turnIndex++
      flip.stealing = true
    }
  }
  if (reveal) {
    if (performance.lastWord) flip.lastWord = performance.lastWord
    else if (!finished && card.word) flip.lastWord = card.word
    if (performance.stealResult) flip.stealResult = performance.stealResult
    return { ...totals, flip, performance: marks }
  }
  if (card.stage || !flipPlayer(room, seat)) return { ...totals, flip }
  return { ...totals, flip, word: card.word, category: card.category }
}

export function jobsView({ card }, seat, reveal) {
  return {
    featured: card.featured,
    ...(reveal || card.stage === 'vote' ? { choices: card.choices } : {}),
    ...(reveal || card.featured === seat.id ? { word: card.choices[card.correct] } : {}),
    ...(reveal ? { correct: card.correct } : {}),
  }
}

export function jobsSubmit({ card }, player, value) {
  const mine = player.id === card.featured
  if (card.stage === 'pitch') check(mine && value === 'ready', 'Only the seller can open guesses.')
  else check(!mine && choice(value, 3), 'Choose a pitch from the list.')
}

export function jobsScore({ card, players }) {
  if (card.stage !== 'vote') return
  const seller = players.find(p => p.id === card.featured)
  for (const p of players) {
    if (p === seller || p.answer !== card.correct) continue
    p.gain = 500
    if (seller) seller.gain += 250
  }
}

export function moodView({ card }) {
  return { prompt: card.prompt, featured: card.featured, axes: card.axes, category: card.category }
}

export function moodScore({ card, players }) {
  const star = players.find(p => p.id === card.featured)
  for (const p of players) if (p !== star) p.gain = moodPoints(p.answer, star?.answer)
}

export function liftView({ card }) {
  return { lift: { floors: card.floors, double: card.double } }
}

export function liftSubmit({ card }, player, value) {
  check(choice(value, card.floors.length), 'Choose a floor.')
}

export function liftScore({ card, players }) {
  const answers = players.map(p => p.answer)
  for (const p of players) p.gain = liftPayout(card.floors, answers, p.answer)
}

export function bidView({ card }, seat, reveal) {
  const tip = card.tips[seat.id]
  return { auction: {
    items: card.items, range: card.range, copies: card.copies,
    ...(tip ? { tip } : {}), ...(reveal ? { sales: card.sales } : {}),
  } }
}

export function bidSubmit({ card }, player, value) {
  check(player.token !== null && Object.hasOwn(card.tips, player.id), 'Join the auction to bid.')
  check(validBid(value), 'Bid up to 10 coins across the three items.')
}

export function bidScore({ card, players }) {
  const bids = Object.fromEntries(players.map(p => [p.id, p.answer]))
  const { sales, gains } = sellLots(card.values, card.copies, bids)
  card.sales = sales
  for (const p of players) p.gain = gains[p.id] ?? 0
}

export function bankSubmit(room, player, value) {
  check(validShot(value), 'Set the angle and power of your shot.')
}

export function bankScore({ card, players }) {
  const shots = shotResults(card, Object.fromEntries(players.map(p => [p.id, p.answer])))
  // Devices can recreate the motion from two integers. The server's
  // rounded distances and ties are final, even across browser engines.
  card.ranking = shots.map(({ id, distance, closest, gain, star }) =>
    ({ id, distance, closest, gain, ...(star ? { star } : {}) }))
  for (const p of players) p.gain = shots.find(s => s.id === p.id)?.gain ?? 0
}

export function mixView(room, seat, reveal) {
  const { track, missing, unlockAt } = room.card
  // The host device provides the music, including when it also plays.
  const speaker = seat === room.host || seat.id === room.host.playerId
  return {
    choices: instruments, trackTitle: styleFor(track).name, unlockAt,
    ...(speaker ? { audio: { track, missing } } : {}),
    ...(reveal ? { correct: missing } : {}),
  }
}

export function mixSubmit({ card }, player, value) {
  check(Date.now() >= card.unlockAt, 'Listen to the second mix first.')
  check(choice(value, 4), 'Choose one instrument.')
  if (card.missing === value) player.gain = 1000
}

export function circuitView({ card }, seat, reveal) {
  return { choices: card.words, ...(reveal ? { example: card.example, rare: card.rare } : {}) }
}

export function quizView({ card }, seat, reveal) {
  return {
    prompt: card.question,
    category: card.category ?? 'General knowledge',
    ...(card.difficulty ? { questionDifficulty: card.difficulty } : {}),
    ...(card.quizArt ? { quizArt: card.quizArt } : {}),
    choices: card.choices,
    // Record the current question on guest devices even if someone
    // returns to the lobby early. Answers still wait for the reveal.
    ...(card.quizCard !== undefined ? { quizCard: card.quizCard } : {}),
    ...(reveal ? { correct: card.correct, fact: card.fact } : {}),
  }
}

export function quizSubmit({ card }, player, value, { points }) {
  check(choice(value, card.choices.length), 'Choose an answer.')
  if (card.correct === value) player.gain = points
}

export function syncView({ card }, seat, reveal) {
  return {
    prompt: card.prompt,
    ...(reveal ? { matches: card.matches, matchRevision: card.revision ?? 0, canUndoMatch: !!card.previous?.length } : {}),
  }
}

// Only the first response is accepted, and its original spelling
// represents the group at reveal, regardless of seating order.
export function syncAnswer({ card }, player, value) {
  const text = cleanText(value, 36)
  const key = phraseKey(text)
  check(key.length, 'Enter a word or phrase of up to 36 characters.')
  const group = card.matches.find(match => sameIdea(match.text, text))
  if (group) {
    group.ids.push(player.id)
    // Name both, or nobody can tell why mom matched mother.
    if (![group.text, ...group.also ?? []].some(other => sameAnswer(other, text))) group.also = [...group.also ?? [], text]
  } else card.matches.push({ text, ids: [player.id] })
  player.answer = text
}

export function syncScore({ card, players }) {
  card.matches.sort((a, b) => b.ids.length - a.ids.length)
  for (const { ids } of card.matches) {
    for (const p of players) if (ids.includes(p.id)) p.gain = 250 * (ids.length - 1)
  }
}

const isImposter = (card, id) => id === card.imposter || (!!card.accomplice && id === card.accomplice)

const availableSpeaker = p => p.token !== null && (p.socket || p.connected)

// Keep the spoken prefix fixed. Move absent speakers to the back so a
// reconnect can rejoin the queue without interrupting whoever has the mic.
export function refreshClueGuide({ card, players }) {
  const guide = card?.clueGuide
  if (card?.stage !== 'clues' || !guide?.order.length) return false
  const { order, spoken } = guide
  const online = new Set(players.filter(availableSpeaker).map(p => p.id))
  const pending = order.slice(spoken)
  const sorted = [...pending.filter(id => online.has(id)), ...pending.filter(id => !online.has(id))]
  if (sorted.every((id, i) => id === pending[i])) return false
  guide.order = [...order.slice(0, spoken), ...sorted]
  guide.revision++
  return true
}

export function guideClues(room, seat, player, { round, op, revision, speaker }) {
  const { card } = room
  check(room.game === 'imposter' && room.phase === 'play' && card?.stage === 'clues' &&
    room.round === round && room.endAt > Date.now(), 'The clue round has ended.')
  const guide = card.clueGuide
  check(revision === (guide?.revision ?? 0), 'The speaking order changed.')
  const host = controller(room, seat)
  if (op === 'start') {
    check(host && !guide?.order.length, 'Only the host can start guiding the clues.')
    const order = clueOrder(card.speakers, room.gameInstance ?? room.code, room.round)
    card.clueGuide = { order, spoken: 0, revision: revision + 1 }
  } else {
    check(guide?.order.length, 'Start the turn guide first.')
    if (op === 'done') {
      const active = guide.order[guide.spoken]
      check(active && speaker === active && room.players.some(p => p.id === active && availableSpeaker(p)),
        'The next speaker is up.')
      check(host || player.id === active, 'Wait for your turn to speak.')
      guide.spoken++
    } else if (op === 'undo') {
      check(host && guide.spoken > 0, 'Only the host can go back a turn.')
      guide.spoken--
    } else {
      check(host && op === 'stop', 'Only the host can stop guiding the clues.')
      guide.order = []
      guide.spoken = 0
    }
    guide.revision++
  }
  refreshClueGuide(room)
}

export function imposterView({ card }, seat, reveal) {
  // A phone that missed the deal can follow the clues until the
  // next round. Only the original speakers hold roles.
  const speaking = card.speakers.includes(seat.id)
  const odd = isImposter(card, seat.id)
  const duo = !!card.accomplice
  // The caught player gets a single shot. Nobody else needs to see a
  // private word or partner while the guess is in progress.
  if (card.stage === 'steal' && !reveal) return {
    category: card.category, speakers: card.speakers, lastGuess: card.lastGuess, duo,
    ...(card.other && odd ? { word: card.other } : {}),
  }
  let role = {}
  // Even the odd player cannot tell which side they're on.
  if (speaking && card.other) role = { word: odd ? card.other : card.word }
  else if (speaking) role = odd ? { role: 'imposter' } : { role: 'insider', word: card.word }
  return {
    category: card.category, speakers: card.speakers, duo, ...role,
    ...(card.clueGuide ? { clueGuide: { ...card.clueGuide } } : {}),
    ...(speaking && odd && duo ? { partner: seat.id === card.imposter ? card.accomplice : card.imposter } : {}),
    ...(card.lastGuess ? { lastGuess: card.lastGuess } : {}),
    ...(reveal ? { word: card.word, imposter: card.imposter, caught: card.caught, accomplice: card.accomplice } : {}),
    ...(reveal && card.other ? { oddWord: card.other } : {}),
  }
}

export function imposterSubmit({ card }, player, value) {
  if (card.stage === 'steal') {
    check(player.token !== null && player.id === card.lastGuess?.id, 'Only the imposter who was caught can guess now.')
    check(cleanText(value, customLimits.imposter), `Enter a guess of up to ${customLimits.imposter} characters.`)
    return
  }
  check(card.stage === 'vote', 'Wait for voting to start.')
  check(player.token !== null && card.speakers.includes(player.id), 'Only this round’s speakers can vote.')
  // Going offline or leaving after the deal cannot remove a suspect.
  check(value !== player.id && card.speakers.includes(value), 'Vote for another speaker.')
}

const speakersOf = ({ card, players }) => players.filter(p => card.speakers.includes(p.id))
function caughtImposter(room) {
  const popular = popularChoices(speakersOf(room))
  if (popular.size !== 1) return
  const [id] = popular
  if (isImposter(room.card, id)) return id
}

// A caught imposter gets one shot at the word before anyone sees it. Put
// the ballot aside, so the guess can use the normal answer flow.
export function imposterSteal(room) {
  const { card, players } = room
  if (card.stage !== 'vote' || room.settings?.imposter?.lastChance === false) return false
  const accused = caughtImposter(room)
  const imposter = players.find(p => p.id === accused)
  if (!imposter || imposter.token === null) return false
  card.votes = Object.fromEntries(players.map(p => [p.id, p.answer]))
  card.lastGuess = { id: imposter.id }
  card.stage = 'steal'
  for (const p of players) p.answer = undefined
  room.extensions = 0
  return true
}

export function imposterEligible({ card }, player) {
  return player.token !== null && (card.stage === 'steal' ? player.id === card.lastGuess?.id : card.speakers.includes(player.id))
}

// Some pairs, such as alligator and crocodile, are synonyms for drawing
// games but distinct answers here. Prefer the group's exact word over
// a broad alias. Repeating the imposter's own word never counts.
function namesGroupWord(text, { word, other }) {
  if (!text || text.toLowerCase() === other?.toLowerCase()) return false
  if (text.toLowerCase() === word.toLowerCase()) return true
  if (!solvesWord(text, word)) return false
  if (!other || !solvesWord(text, other)) return true
  return phraseKey(text) === phraseKey(word) && phraseKey(text) !== phraseKey(other)
}

export function imposterScore(room) {
  const { card, players } = room
  if (card.votes) {
    const text = cleanText(players.find(p => p.id === card.lastGuess?.id)?.answer, customLimits.imposter)
    card.lastGuess = { ...card.lastGuess, ...(text && !room.family ? { text } : {}), right: namesGroupWord(text, card) }
    for (const p of players) p.answer = card.votes[p.id]
  }
  const stolen = card.lastGuess?.right
  const speakers = speakersOf(room)
  const popular = popularChoices(speakers)
  card.caught = !!caughtImposter(room)
  for (const p of speakers) {
    if (card.caught) p.gain = isImposter(card, p.id) ? stolen ? 500 : 0 : stolen ? 250 : 500
    if (popular.size && !card.caught && isImposter(card, p.id)) p.gain = 1000
  }
}

export function likelySubmit({ players }, player, value) {
  check(players.some(p => p.id === value && p.token !== null), 'Choose a player.')
}

export function dilemmaView({ card }, seat, reveal) {
  const debating = card.stage === 'debate'
  return {
    prompt: 'Would you rather…', choices: debating ? card.choices : card,
    ...(debating ? { split: { totals: card.totals, side: card.first[seat.id], ...(reveal ? { switches: card.switches } : {}) } } : {}),
  }
}

export function dilemmaSubmit(room, player, value) {
  if (room.card.stage === 'debate') {
    check(player.token !== null && room.card.first[player.id] !== undefined, 'Only first-round voters can switch.')
  }
  check(value === 0 || value === 1, 'Choose one of the two options.')
}

function popularChoices(players) {
  const votes = new Map()
  for (const { answer } of players) {
    if (answer !== undefined) votes.set(answer, (votes.get(answer) ?? 0) + 1)
  }
  const high = Math.max(0, ...votes.values())
  return new Set([...votes.keys()].filter(value => votes.get(value) === high))
}

export function majorityScore({ card, players }) {
  if (card?.stage === 'debate') finishDebate({ card, players })
  const popular = popularChoices(players)
  for (const p of players) if (popular.has(p.answer)) p.gain = 500
}

export function estimateView({ card }, seat, reveal) {
  return { prompt: card.question, unit: card.unit, ...(reveal ? { correct: card.answer, fact: card.fact } : {}) }
}

export function estimateSubmit(room, player, value) {
  check(Number.isInteger(value) && value >= 0 && value <= 999999, 'Enter a whole number from 0 to 999,999.')
}

export function estimateScore({ card, players }) {
  const guesses = players.filter(p => p.answer !== undefined)
  const distance = p => Math.abs(p.answer - card.answer)
  const best = Math.min(...guesses.map(distance))
  for (const p of guesses) p.gain = estimatePoints(distance(p), best, card.answer, players.length === 1)
}

export function timelineView({ card, players }, seat, reveal) {
  return {
    prompt: 'Put these events in order', choices: card.map(item => item.event),
    ...(reveal ? {
      years: card.map(item => item.year),
      answers: Object.fromEntries(players.filter(p => p.answer !== undefined).map(p => [p.id, p.answer])),
    } : {}),
  }
}

export function timelineSubmit({ card }, player, value) {
  check(typeof value === 'string' && /^[0-3]{4}$/.test(value) && new Set(value).size === 4,
    'Use each event exactly once.')
  const sorted = card.map(item => item.year).sort((a, b) => a - b)
  player.gain = [...value].filter((index, i) => card[index].year === sorted[i]).length * 250
}

export function readroomView({ card }, seat, reveal) {
  return {
    prompt: card.prompt,
    ...(card.stage === 'predict' ? { respondents: card.respondents } : {}),
    ...(reveal && card.correct !== undefined ? { correct: card.correct } : {}),
  }
}

export function readroomSubmit({ card }, player, value) {
  if (card.stage === 'raise') check(value === 0 || value === 1, 'Choose yes or no.')
  else check(choice(value, card.respondents + 1), 'Choose a valid count.')
}

// A lone response is identifiable. With two, each person can work out the
// other's answer. Don't even store a total for small groups.
export function readroomBallot({ card, players }) {
  const raised = players.filter(p => p.answer !== undefined)
  card.respondents = raised.length
  card.stage = 'predict'
  if (raised.length < 3) return false
  card.correct = raised.reduce((sum, p) => sum + p.answer, 0)
}

export function readroomScore({ card, players }) {
  for (const p of players) {
    if (p.answer === undefined) continue
    if (p.answer === card.correct) p.gain = 1000
    else if (Math.abs(p.answer - card.correct) === 1) p.gain = 500
  }
}

export function entriesView(room, seat, reveal) {
  const { card } = room
  const { entries, prompt } = card
  if (!entries) return { prompt }
  if (card.playoff && !reveal) return { prompt, ...playoffView(room, seat) }
  const mine = entries.findIndex(entry => entry.author === seat.id)
  return {
    prompt, choices: entries.map(entry => entry.text),
    ...(mine >= 0 ? { mine } : {}),
    ...(reveal ? { authors: entries.map(entry => entry.author) } : {}),
    ...(card.playoff ? { playoff: card.playoff } : {}),
  }
}

export function museumView(room, seat, reveal) {
  const { entries, correct, fact } = room.card
  return { ...entriesView(room, seat, reveal), ...(entries && reveal ? { correct, fact } : {}) }
}

export function dubView(room, seat, reveal) {
  const { dub, cueTargets } = room.card
  const myCue = reveal ? cueTargets?.[seat.id] : undefined
  return { dub: myCue === undefined ? dub : { ...dub, myCue }, ...entriesView(room, seat, reveal) }
}

export function entriesSubmit({ card }, player, value) {
  if (card.playoff) {
    check(canJudge(card, player), 'Other players decide the playoff.')
    check(choice(value, 2), 'Choose one of the two finalists.')
    return
  }
  const { entries } = card
  check(choice(value, entries.length), 'Choose a response.')
  check(entries[value].author !== player.id, 'Vote for someone else’s response.')
}

// Every vote credits the author. Museum labels can also be the real one,
// and the house's own labels have no author to reward.
export const entriesScore = (reward, bonus = 0) => ({ card, players }) => {
  if (card.playoff) return scorePlayoff({ card, players })
  for (const p of players) {
    if (p.answer === undefined) continue
    if (bonus && p.answer === card.correct) p.gain += bonus
    const { author } = card.entries[p.answer]
    if (author) players.find(candidate => candidate.id === author).gain += reward
  }
}

export const written = limit => (room, player, value) => {
  const text = cleanText(value, limit)
  check(/[^\p{Cf}\p{Mn}\s]/u.test(text), `Write a response of up to ${limit} characters.`)
  return text
}

export function dubWrite(room, player, value, extra) {
  const text = written(52)(room, player, value)
  setEffect(room.card, player, extra.effect)
  return text
}

export function museumWrite({ card, players }, player, value) {
  const text = cleanText(value, 80)
  const key = phraseKey(text)
  check(key, 'Write a label of up to 80 characters.')
  // Never identify whether a match came from a guest, the collection
  // or the house bluff. Keep the accepted text private until voting.
  const taken = [card.use, card.fake, ...players.map(p => p.answer)]
  check(!taken.some(label => label !== undefined && sameAnswer(label, text)),
    'That label is taken. Try a different idea.')
  return text
}

// Discard who wrote what order, then open the vote if there is one to hold.
function openEntries(room, labels) {
  room.card.stage = 'vote'
  return shuffle([...room.players.filter(p => p.answer !== undefined)
    .map(p => ({ author: p.id, text: p.answer })), ...labels])
}

export function entriesBallot(room) {
  room.card.entries = openEntries(room, [])
  return room.card.entries.length > 0
}

export function dubVote(room) {
  const entries = openEntries(room, [])
  dubBallot(room.card, entries)
  room.card.entries = entries
  return entries.length > 0
}

export function museumBallot(room) {
  const { card } = room
  // The two house labels keep the ballot playable even if everyone
  // missed the writing stage. Neither one is credited to a guest.
  const entries = openEntries(room, [{ author: '', text: card.use }, { author: '', text: card.fake }])
  card.correct = entries.findIndex(entry => entry.text === card.use)
  card.entries = entries
}

export function vaultBallot({ card, players }) {
  const answers = players.filter(p => p.answer !== undefined).map(p => [p.id, p.answer])
  card.guesses = Object.fromEntries(answers)
  card.stage = 'back'
  return answers.length > 0
}

export function whosaidView(room, seat, reveal) {
  const fact = room.facts?.[room.round - 1]
  return {
    prompt: room.card.stage === 'write' ? room.card.factsEach === 2 ? 'Write one or two true facts about yourself.' : 'Write one true fact about yourself.' : fact?.text ?? '',
    ...(room.card.factsEach === 2 ? { secondFact: true } : {}),
    ...(fact?.author === seat.id ? { isAuthor: true } : {}),
    ...(reveal && fact ? { author: fact.author } : {}),
  }
}

// Your own name would end the round. Only an exact match counts, capital
// included, so a player called May can still write "I may".
function anonymous({ name }, text) {
  const words = value => value.split(/[^\p{L}\p{N}]+/u)
  check(!/^\p{Lu}/u.test(name) || !words(text).includes(name), 'Leave your name out, or everyone will know it’s you.')
  return text
}

export function whosaidWrite(room, player, value, extra) {
  const { second } = extra
  const first = anonymous(player, written(100)(room, player, value))
  // The second fact is a bonus. Leaving it out is always fine.
  if (room.card.factsEach === 2 && typeof second === 'string' && second.trim()) {
    const text = anonymous(player, written(100)(room, player, second))
    if (phraseKey(text) !== phraseKey(first)) room.card.seconds[player.id] = text
  }
  return first
}

export function whosaidSubmit({ players }, player, value) {
  check(players.some(p => p.id === value), 'Choose a player.')
}

export function whosaidBallot(room) {
  const { seconds } = room.card
  const extras = room.players.filter(p => p.answer !== undefined && Object.hasOwn(seconds, p.id))
    .map(p => ({ author: p.id, text: seconds[p.id] }))
  room.facts = openEntries(room, extras)
  return room.facts.length > 0
}

export function whosaidScore({ facts, players, round }) {
  const fact = facts?.[round - 1]
  if (!fact) return
  for (const p of players) {
    // The author participates to avoid giving themselves away. Discard
    // their decoy before any ballot totals or results leave the server.
    if (p.id === fact.author) p.answer = undefined
    else if (p.answer === fact.author) p.gain = 500
  }
}
