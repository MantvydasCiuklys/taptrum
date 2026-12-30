import { shuffle } from './deal.mjs'
import { check } from './validation.mjs'
import { validPreview } from './photo.mjs'

// A separate, ephemeral ballot for each round. The room, normal state stream,
// replay data and logs only ever need a marker for a shared entry.
const albums = new WeakMap()

function validClip(value) {
  // 0.25–3 seconds of headerless 16 kHz, mono, companded sample bytes.
  // Never run uploaded audio through a file parser on the server or client.
  return typeof value === 'string' && value.length >= 5336 && value.length <= 64000 &&
    value.length % 4 === 0 && /^[a-zA-Z0-9+/]+={0,2}$/.test(value)
}

export function mediaSubmit(room, player, value) {
  const { card } = room
  const sound = room.game === 'soundbooth'
  const what = sound ? 'clip' : 'photo'
  check(Object.hasOwn(room.host, 'socket'), 'Sharing requires a live room.')
  if (value === 'pass') {
    player.answer = 'pass'
  } else if (card.stage === 'write') {
    if (sound) check(validClip(value), 'Make a new sound or pass.')
    else check(validPreview(value), 'Choose a different picture or pass.')
    if (!albums.has(card)) albums.set(card, new Map())
    albums.get(card).set(player.id, value)
    player.answer = 'shared'
  } else {
    check(Number.isInteger(value) && card.entries[value], 'Choose a ' + what + '.')
    check(card.entries[value].author !== player.id, 'Vote for someone else’s ' + what + '.')
    player.answer = value
  }
}

export function withdrawMedia({ game, card }, player) {
  if ((game === 'photo' || game === 'soundbooth') && card?.stage === 'write') albums.get(card)?.delete(player.id)
}

export function openMedia({ card }) {
  const album = albums.get(card)
  card.entries = album ? shuffle([...album.keys()].map(author => ({ author }))) : []
  card.stage = 'vote'
  return card.entries.length > 0
}

export function mediaAlbum({ card, gameInstance, phase, round }, request) {
  if (card?.stage !== 'vote' || !['play', 'reveal'].includes(phase) ||
      request?.instance !== gameInstance || request?.round !== round) return null
  const album = albums.get(card)
  return album ? card.entries.map(entry => album.get(entry.author)) : null
}

export function clearMedia(room) {
  albums.delete(room.card)
}

export function mediaScore({ card, players }) {
  for (const [index, entry] of card.entries.entries()) {
    entry.votes = players.filter(p => p.answer === index).length
    const author = players.find(p => p.id === entry.author)
    if (author) author.gain += 100 * entry.votes
  }
}

export function mediaView({ game, card, phase }, seat, reveal) {
  const entries = phase === 'final' ? [] : card.entries ?? []
  const mine = entries.findIndex(entry => entry.author === seat.id)
  const ballot = { entries: entries.map(entry => ({
    ...game === 'photo' ? {src:''} : {},
    ...reveal ? entry : {},
  })) }
  if (mine >= 0) ballot.mine = mine
  return { prompt: card.prompt, stage: card.stage, answer: seat.answer, [game === 'photo' ? 'photo' : 'booth']: ballot }
}
