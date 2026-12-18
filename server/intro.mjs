import { tracks } from './decks/intro.mjs'
import { take, shuffle } from './deal.mjs'
import { check, cleanText } from './validation.mjs'
import { clipAt, clipPoints, introLeadIn, midiKey } from '../shared/intro.mjs'

// Audio files and playback offsets live exclusively on the host's device.
// Only the reviewed labels are needed to deal, score and reveal a round.
export function setPlaylist(room, seat, input) {
  check(room.game === 'intro' && room.phase === 'lobby' && seat === room.host, 'Only the host can choose music in the lobby.')
  check(Array.isArray(input) && input.length <= 24, 'Choose up to 24 tracks.')
  if (!input.length) {
    delete room.playlist
    return
  }
  check(input.length >= 4, 'Choose at least four tracks.')
  const titles = Array.from(input, t => cleanText(t, 56))
  check(titles.every(t => /[^\p{Cf}\p{Mn}\s]/u.test(t)), 'Give each song a title of 1–56 characters.')
  check(new Set(titles.map(t => t.toLowerCase())).size === titles.length, 'Give each song a different title.')
  const recent = (room.playlist?.recent ?? []).filter(t => titles.includes(t))
  room.playlist = { titles, recent }
}

function localTrack({playlist, round}) {
  const { titles, recent } = playlist
  if (round === 1) playlist.thisGame = []
  // Finish all unplayed songs before reshuffling. The next cycle may
  // start mid-game, so exclude everything already heard in this match.
  const available = titles.filter(t => !playlist.thisGame.includes(t))
  const fresh = available.filter(t => !recent.includes(t))
  const other = available.filter(t => t !== recent.at(-1))
  const [title] = shuffle(fresh.length ? fresh : other.length ? other : available)
  if (!fresh.length) recent.length = 0
  recent.push(title)
  playlist.thisGame.push(title)
  return { title, topic: 'Host playlist', credit: 'From the host’s music', local: true }
}

// A four-note opening can sound alike in different keys. Group the built-in
// tunes once, using the same pitch conversion as the keyboard.
const opening = new Map(tracks.map(({ title, audio }) => {
  const keys = audio.lead.split(' ').filter(token => token[0] !== '-').slice(0, 4)
    .map(token => midiKey(token.split(':')[0]))
  return [title, keys.map(n => n - keys[0]).join(',')]
}))

function alternatives(track, pool) {
  const others = shuffle(pool.filter(title => title !== track.title))
  if (track.local) return others.slice(0, 3)
  const heard = new Set([opening.get(track.title)])
  const distinct = []
  for (const title of others) {
    const motif = opening.get(title)
    if (heard.has(motif)) continue
    heard.add(motif)
    distinct.push(title)
    if (distinct.length === 3) return distinct
  }
  return others.slice(0, 3)
}

export function introDeal(room) {
  const track = room.playlist ? localTrack(room) : take(room, 1)[0]
  // Plausible alternatives from the same category, without consuming
  // any of those melodies from the host's listening history.
  const pool = room.playlist?.titles ?? tracks.filter(t => t.topic === track.topic).map(t => t.title)
  const choices = shuffle([track.title, ...alternatives(track, pool)])
  return {
    track, choices, correct: choices.indexOf(track.title),
    start: Date.now() + introLeadIn, pace: room.settings?.intro?.pace ?? 1, bids: {},
  }
}

export function introSubmit(room, player, value) {
  check(Number.isInteger(value) && value >= 0 && value < 4, 'Pick one of the four titles.')
  const { card } = room
  const elapsed = Date.now() - card.start
  check(elapsed >= 0, 'Wait for the first clip to start.')
  const level = clipAt(elapsed, card.pace)
  card.bids[player.id] = clipPoints(level, room.accuracyOnly)
}

export function introScore({ card, players }) {
  for (const p of players) {
    p.gain = p.answer === card.correct ? card.bids[p.id] : 0
  }
}

export function introView({ card, players, host }, seat, reveal) {
  const { track, start, choices, bids, correct } = card
  const intro = { start }
  // The host may be playing along on a phone. An attached TV and all
  // guest phones receive neither the notation nor the song's catalogue ID.
  if (seat === host || (host.playerId && seat.id === host.playerId)) {
    if (track.local) intro.local = track.title
    else intro.audio = track.audio
  }
  const view = { prompt: 'Which tune is this?', category: track.topic, choices, intro }
  if (seat.answer !== undefined) {
    view.answer = seat.answer
    intro.bid = bids[seat.id]
  }
  if (reveal) {
    intro.credit = track.credit
    view.correct = correct
    view.answers = Object.fromEntries(players.filter(p => p.answer !== undefined).map(p => [p.id, p.answer]))
  }
  return view
}
