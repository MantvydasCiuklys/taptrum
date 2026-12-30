import { cleanText } from '../shared/input.mjs'

// What each game shows about its players. A good round counts once, however
// many points it paid, so one long quiz doesn't decide the whole night.
const goodRounds = {
  brains: ['quiz', 'estimate', 'timeline', 'atlas', 'intro', 'mix', 'recall', 'circuit', 'identity', 'poll'],
  reader: ['mood', 'spotlight', 'whosaid', 'readroom', 'sync', 'link'],
  hands: ['interval', 'bank', 'press'],
}
const kindOf = new Map(Object.entries(goodRounds).flatMap(([kind, games]) => games.map(game => [game, kind])))
export const awardKinds = ['comedian', 'bluffer', 'performer', 'guesser', 'brains', 'reader', 'hands', 'fan',
  'wins', 'comeback', 'detective', 'trivia', 'artist', 'identity', 'flip']

const enough = 2
// Reactions are one tap each, so this award takes a whole evening of them.
const enoughFor = { fan: 10, comeback: 1, detective: 1 }
const maxLines = 12

// Every feat is [player id, award, how many].
function* feats({ game, card, players, performance, drawer }) {
  const votesFor = author => players.filter(p => p.answer !== undefined && card.entries?.[p.answer]?.author === author).length +
    (card.playoff?.qualified[card.entries?.findIndex(entry => entry.author === author)] ?? 0)
  const earned = (id, points) => (players.find(p => p.id === id)?.gain ?? 0) / points
  if (game === 'punchline' || game === 'dub' || game === 'photo') {
    for (const p of players) yield [p.id, 'comedian', votesFor(p.id)]
  } else if (game === 'soundbooth') {
    for (const clip of card.entries ?? []) yield [clip.author, 'comedian', clip.votes ?? 0]
  } else if (game === 'museum' || (game === 'frame' && card.stage === 'vote')) {
    for (const p of players) if (p.id !== card.artist) yield [p.id, 'bluffer', votesFor(p.id)]
  } else if (game === 'edit') yield [card.editor, 'bluffer', earned(card.editor, 500)]
  else if (game === 'tales') yield [card.speaker, 'bluffer', earned(card.speaker, 500)]
  else if (game === 'imposter') {
    for (const id of [card.imposter, card.accomplice]) if (id) yield [id, 'bluffer', earned(id, 500)]
  }
  else if (game === 'parcel') for (const id of card.rogues) yield [id, 'bluffer', earned(id, 500)]
  else if (game === 'draw') {
    yield [drawer, 'performer', earned(drawer, 500)]
    for (const p of players) if (p.answer === true) yield [p.id, 'guesser', 1]
  } else if (game === 'mime' || game === 'describe') {
    yield [performance.performer, 'performer', performance.solved]
    for (const { guesser } of performance.marks) if (guesser) yield [guesser, 'guesser', 1]
  } else if (game === 'jobs') yield [card.featured, 'performer', earned(card.featured, 250)]
  else if (kindOf.has(game)) for (const p of players) yield [p.id, kindOf.get(game), Number(p.gain >= 500)]
}

// Keep the line most of the room loved, for one more laugh at the end.
function favorite({ game, card, players }) {
  if ((game !== 'punchline' && game !== 'dub') || !card.entries) return
  const counts = card.entries.map((_, index) => players.filter(p => p.answer === index).length + (card.playoff?.qualified[index] ?? 0))
  const votes = Math.max(0, ...counts)
  const index = counts.indexOf(votes)
  if (votes < enough || counts.lastIndexOf(votes) !== index) return
  const { author, text } = card.entries[index]
  return { game, prompt: cleanText(card.prompt, 200), text, by: author, votes }
}

export function noteFeat(player, kind, count = 1) {
  player.feats = { ...player.feats, [kind]: (player.feats?.[kind] ?? 0) + count }
}

export function noteRound(room) {
  for (const [id, kind, count] of feats(room)) {
    const player = count > 0 && room.players.find(p => p.id === id)
    if (player) noteFeat(player, kind, count)
  }
  const line = !room.family && favorite(room)
  if (line) room.lines = [...(room.lines ?? []), line].sort((a, b) => b.votes - a.votes).slice(0, maxLines)
}

// Awards live on the seat, so they leave with their owner.
export function recapView(room, players) {
  const awards = awardKinds.flatMap(kind => {
    const score = p => (kind === 'wins' ? p.wins : p.feats?.[kind]) ?? 0
    const count = Math.max(0, ...players.map(score))
    const ids = players.filter(p => score(p) === count).map(p => p.id)
    return count >= (enoughFor[kind] ?? enough) && ids.length <= 2 ? [{ kind, ids, count }] : []
  })
  const lines = room.family ? [] : (room.lines ?? []).filter(line => players.some(p => p.id === line.by)).slice(0, 5)
  return { ...(awards.length ? { awards } : {}), ...(lines.length ? { lines } : {}) }
}
