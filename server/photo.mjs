import { shuffle } from './deal.mjs'
import { check } from './validation.mjs'

// Never put image bytes into a Room, the normal state stream or replay
// history. A room member requests the current ballot once when it opens.
const albums = new WeakMap()
const prefix = 'data:image/jpeg;base64,'

function validPreview(value) {
  if (typeof value !== 'string' || value.length > 60000 || !value.startsWith(prefix)) return false
  let bytes
  try { bytes = atob(value.slice(prefix.length)) } catch { return false }
  const byte = i => bytes.charCodeAt(i)
  const word = i => byte(i) * 256 + byte(i + 1)
  if (word(0) !== 0xffd8 || word(bytes.length - 2) !== 0xffd9) return false
  // Accept bounded canvas exports. Reject EXIF, comments, unknown frame
  // formats and embedded thumbnails, even for direct socket submissions.
  let frame = false
  for (let i = 2; i < bytes.length - 2;) {
    if (byte(i++) !== 0xff) return false
    const marker = byte(i++)
    const size = word(i)
    if (size < 2 || i + size >= bytes.length - 2) return false
    if (marker === 0xda) return frame && size >= 8
    if (marker === 0xc0 || marker === 0xc2) {
      if (frame || size < 11 || byte(i + 2) !== 8) return false
      const width = word(i + 5), height = word(i + 3)
      if (Math.min(width, height) < 8 || Math.max(width, height) > 768) return false
      frame = true
    } else if (marker === 0xe0) {
      if (size !== 16 || bytes.slice(i+2, i+7) !== 'JFIF\0') return false
    } else if (![0xdb, 0xc4, 0xdd, 0xe2, 0xee].includes(marker)) return false
    i += size
  }
  return false
}

export function photoSubmit(room, player, value) {
  const { card } = room
  check(Object.hasOwn(room.host, 'socket'), 'Photos require a live room.')
  if (value === 'pass') {
    player.answer = 'pass'
  } else if (card.stage === 'write') {
    check(validPreview(value), 'Choose a different picture or pass.')
    if (!albums.has(card)) albums.set(card, new Map())
    albums.get(card).set(player.id, value)
    player.answer = 'shared'
  } else {
    check(Number.isInteger(value) && card.entries[value], 'Choose a photo.')
    check(card.entries[value].author !== player.id, 'Vote for someone else’s photo.')
    player.answer = value
  }
}

export function withdrawPhoto({ game, card }, player) {
  if (game === 'photo' && card?.stage === 'write') albums.get(card)?.delete(player.id)
}

export function openPhotos({ card }) {
  const album = albums.get(card)
  card.entries = album ? shuffle([...album.keys()].map(author => ({ author }))) : []
  card.stage = 'vote'
  return card.entries.length > 0
}

export function photoAlbum(room, request) {
  const { game, card, gameInstance, phase, round } = room
  if (game !== 'photo' || card?.stage !== 'vote' || !['play', 'reveal'].includes(phase) ||
      request?.instance !== gameInstance || request?.round !== round) return null
  const album = albums.get(card)
  return album ? card.entries.map(entry => album.get(entry.author)) : null
}

export function clearPhotos(room) {
  albums.delete(room.card)
}

export function photoScore({ card, players }) {
  for (const [index, entry] of card.entries.entries()) {
    entry.votes = players.filter(p => p.answer === index).length
    players.find(p => p.id === entry.author).gain += 100 * entry.votes
  }
}

export function photoView({ card, phase }, seat, reveal) {
  const entries = phase === 'final' ? [] : card.entries ?? []
  const mine = entries.findIndex(entry => entry.author === seat.id)
  const photo = { entries: entries.map(entry => reveal ? { src: '', ...entry } : { src: '' }) }
  if (mine >= 0) photo.mine = mine
  return { prompt: card.prompt, stage: card.stage, answer: seat.answer, photo }
}
