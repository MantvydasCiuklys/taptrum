import { shuffle, take } from './deal.mjs'
import { phraseKey, sameAnswer } from './guessing.mjs'
import { packSketch, unpackSketch } from './strokes.mjs'
import { check, cleanText } from './validation.mjs'

// Frame Job. Everyone draws an odd title at once, then everyone invents
// titles for other drawings at once. The rounds are quick votes on one
// drawing each, so a table of twelve never waits through twelve turns.
const maxFakes = 3
const titleLimit = 60
const here = player => player.token !== null

export function frameRounds({ frame, players }, waiting) {
  if (!frame) return waiting
  return Math.max(1, frame.show ? frame.show.length : players.length)
}

export function frameDeal(room) {
  if (room.round > 1) return exhibit(room)
  const cards = take(room, room.players.length)
  room.frame = {
    cards: Object.fromEntries(room.players.map((p, i) => [p.id, cards[i]])),
    art: {}, titles: {}, jobs: {},
  }
  return { stage: 'sketch' }
}

export function submitSketch(room, player, action) {
  const { card, frame, phase, round, endAt } = room
  check(room.game === 'frame' && Object.hasOwn(frame?.cards ?? {}, player.id), 'Only the artists can send a drawing.')
  check(phase === 'play' && card.stage === 'sketch' && endAt > Date.now() && action.round === round,
    'Drawing time has ended.')
  check(player.answer === undefined, 'You’ve already sent your drawing.')
  const picture = packSketch(action.strokes)
  check(picture, 'Send a drawing with up to 200 strokes and 2,000 points.')
  frame.art[player.id] = picture
  player.answer = true
}

// Seat everyone in a ring and title the drawings just behind you. Each
// drawing gets the same number of fakes and nobody is handed their own.
// Drawings by people who left go to whoever has the least to do.
function shareOut(artists, writers) {
  const ring = shuffle(writers)
  const jobs = Object.fromEntries(ring.map(id => [id, []]))
  const present = artists.filter(id => ring.includes(id))
  for (const artist of present) {
    const start = ring.indexOf(artist) + 1
    for (let i = 0; i < Math.min(maxFakes, ring.length - 1); i++) jobs[ring[(start + i) % ring.length]].push(artist)
  }
  for (const artist of artists.filter(id => !ring.includes(id))) {
    const freest = [...ring].sort((a, b) => jobs[a].length - jobs[b].length).slice(0, maxFakes)
    for (const id of freest) jobs[id].push(artist)
  }
  return jobs
}

// Runs when the drawing time ends. Only drawings that arrived are shown.
export function openTitles(room) {
  const { card, frame, players } = room
  if (card.stage !== 'sketch') return false
  frame.show = shuffle(Object.keys(frame.art))
  if (!frame.show.length) return false
  frame.jobs = shareOut(frame.show, players.filter(here).map(p => p.id))
  card.stage = 'write'
  room.extensions = 0
  for (const p of players) p.answer = undefined
  return true
}

const written = (frame, id) => Object.values(frame.titles).flat().filter(entry => entry.author === id).length

function addTitle({ frame }, player, value) {
  const jobs = frame.jobs[player.id] ?? []
  const artist = jobs[written(frame, player.id)]
  check(artist, 'You have no drawings left to title.')
  const text = cleanText(value, titleLimit)
  const key = phraseKey(text)
  check(key, `Write a title of up to ${titleLimit} characters.`)
  // A phone that lost the reply sends the same title again. Don't let it
  // land on the next drawing.
  const own = Object.values(frame.titles).flat().filter(entry => entry.author === player.id)
  check(!own.some(entry => phraseKey(entry.text) === key), 'You’ve used that title. Try a different idea.')
  const { title, decoy } = frame.cards[artist]
  const entries = frame.titles[artist] ?? []
  // Don't say whether it matched the real title or somebody's bluff.
  check(![title, decoy, ...entries.map(entry => entry.text)].some(taken => sameAnswer(taken, text)),
    'That title is taken. Try a different idea.')
  frame.titles[artist] = [...entries, { author: player.id, text }]
  if (written(frame, player.id) === jobs.length) player.answer = true
}

function castVote({ card }, player, value) {
  check(card.stage === 'vote' && player.id !== card.artist, 'You can’t vote on your own drawing.')
  check(Number.isInteger(value) && value >= 0 && value < card.entries.length, 'Choose a title.')
  check(card.entries[value].author !== player.id, 'Vote for someone else’s title.')
  player.answer = value
}

export function frameAnswer(room, player, value) {
  if (room.card.stage === 'write') addTitle(room, player, value)
  else castVote(room, player, value)
}

export function frameEligible({ card, frame }, player) {
  if (!here(player)) return false
  if (card.stage === 'sketch') return Object.hasOwn(frame.cards, player.id)
  if (card.stage === 'write') return frame.jobs[player.id]?.length > 0
  return card.artist !== player.id
}

// A house title fills in when a drawing has fewer fakes than usual.
function exhibit({ frame, round }) {
  const artist = frame.show[round - 1]
  const { title, decoy } = frame.cards[artist]
  const fakes = frame.titles[artist] ?? []
  const house = fakes.length < maxFakes ? [title, decoy] : [title]
  const entries = shuffle([...fakes, ...house.map(text => ({ author: '', text }))])
  return { stage: 'vote', artist, entries, correct: entries.findIndex(entry => entry.text === title) }
}

export function openGallery(room) {
  room.card = exhibit(room)
}

export function frameScore({ card, players }) {
  if (card.stage !== 'vote') return
  const pay = (id, points) => {
    const player = players.find(p => p.id === id)
    if (player) player.gain += points
  }
  for (const { id, answer } of players) {
    if (answer === undefined) continue
    if (answer === card.correct) {
      pay(id, 500)
      pay(card.artist, 250)
    } else pay(card.entries[answer].author, 250)
  }
}

function writingView({ frame }, seat) {
  const step = written(frame, seat.id)
  const jobs = frame.jobs[seat.id]
  // One drawing at a time keeps each update small.
  return jobs?.[step] ? { strokes: unpackSketch(frame.art[jobs[step]]), step: step + 1, count: jobs.length } : {}
}

export function frameView(room, seat, reveal) {
  const { card, frame, phase, players } = room
  if (phase === 'final') return { prompt: '' }
  const { stage, artist, entries, correct } = card
  const view = { prompt: '', stage, ...(seat.answer !== undefined ? { answer: seat.answer } : {}) }
  if (stage === 'sketch') {
    return { ...view, prompt: reveal || seat.answer ? '' : frame.cards[seat.id]?.title ?? '' }
  }
  if (stage === 'write') return { ...view, frame: writingView(room, seat) }
  const mine = entries.findIndex(entry => entry.author === seat.id)
  return {
    ...view, choices: entries.map(entry => entry.text), frame: { artist, strokes: unpackSketch(frame.art[artist]) },
    ...(mine >= 0 ? { mine } : {}),
    ...(reveal ? {
      correct, authors: entries.map(entry => entry.author),
      answers: Object.fromEntries(players.filter(p => p.answer !== undefined).map(p => [p.id, p.answer])),
    } : {}),
  }
}
