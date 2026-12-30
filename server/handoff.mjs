import { check } from './validation.mjs'
import { encodeDraws, decodeDraws, packDeck } from '../shared/quiz-codec.mjs'
import { keepPacks } from './custom.mjs'

const connected = p => !!p.socket || p.connected === true
export const isDisplay = seat => seat?.watchOnly === true
const between = room => room.phase === 'lobby' || room.phase === 'final' || room.pausedAt != null
const available = room => !room.sharedPhone && between(room) && room.flow?.kind !== 'ready' && room.tiebreak?.stage !== 'answer'
const eligible = (room, player) => player && room.players.includes(player) && player.id !== room.host.playerId &&
  !player.resting && player.token && connected(player)

export function handoffView(room, seat) {
  const offer = room.offer
  if (!offer || !available(room) || offer.until <= Date.now()) return
  if (seat !== room.host && seat.id !== offer.id) return
  return { id:offer.id, key:offer.key, until:offer.until }
}

export function inviteHost(room, seat, id) {
  check(seat === room.host, 'Only the current host can pass the room.')
  if (id === null) {
    delete room.offer
    return
  }
  check(available(room), 'Pause or return to the lobby to pass hosting.')
  const player = room.players.find(p => p.id === id)
  check(eligible(room, player), 'Choose a connected player.')
  room.offer = { id, key:crypto.randomUUID(), until:Date.now()+60_000 }
}

// The room continues using one history for the whole party. After a
// handoff, send the new host only the cards played since the transfer.
// An old browser's private deck counters don't belong on a different one.
const cache = new WeakMap()
export function hostDeck(room, key) {
  const deck = room.history?.[key]
  if (!deck) return
  const earlier = room.beforeHandoff?.[key]
  if (!earlier) return packDeck(deck)
  const known = cache.get(deck)
  if (known?.earlier === earlier) return known.value
  const prior = decodeDraws(earlier, deck.draws.length)
  if (!prior) return
  let dealt = 0
  const draws = deck.draws.map((count, i) => {
    const delta = Math.max(0, count-(prior[i]??0))
    dealt += delta
    return delta
  })
  const value = dealt ? packDeck({draws,recent:deck.recent.slice(-dealt)}) : undefined
  cache.set(deck, { earlier, value })
  return value
}

// The same privacy boundary applies when an offline host is replaced, a
// departing host names a successor, or a player accepts an invitation.
export function finishHandoff(room, formerId, player) {
  delete player.seenQuiz
  delete player.seenDraw
  delete player.seenWords
  delete player.joinReceipt
  keepPacks(room, formerId, player.id)
  // Audio files only exist on the previous host's device. Further rounds
  // use the built-in deck until the new host chooses their own tracks.
  delete room.playlist
  room.beforeHandoff = Object.fromEntries(Object.entries(room.history ?? {}).map(
    ([key,deck]) => [key, encodeDraws(deck.draws)]))
  room.remote = player.id
  room.handoffs = (room.handoffs ?? 0)+1
  delete room.offer
}

// Keep each session object and credential on its own device. Socket.IO and
// polling clients can retry or reload without a token handoff. A seat in
// the game keeps its player ID, wins, scores, team, drawings and votes.
export function answerHost(room, seat, action) {
  const offer = handoffView(room, seat)
  check(offer && seat.id === offer.id && action.key === offer.key && typeof action.accept === 'boolean',
    'That host invitation has expired.')
  if (!action.accept) {
    delete room.offer
    return
  }
  check(eligible(room, seat), 'Join the next game before taking over.')
  const original = room.host
  const linked = room.players.find(p => p.id === original.playerId)
  const active = connected(seat)
  const {token, socket, seenAt, last, grace, answerGrace, ...profile} = seat
  clearTimeout(grace)
  clearTimeout(answerGrace)
  profile.connected = active
  // Only game records move into the tokenless player profile. Preserve the
  // original socket references so both devices receive their new views.
  for (const key of Object.keys(seat)) delete seat[key]
  Object.assign(seat, {id:'host', playerId:profile.id, token})
  if (socket) seat.socket = socket
  if (seenAt != null) seat.seenAt = seenAt
  if (last) seat.last = last
  if (!socket) seat.connected = true
  room.players[room.players.indexOf(seat)] = profile
  delete original.playerId
  if (linked) {
    const online = Object.hasOwn(original, 'socket') ? !!original.socket : connected(linked)
    Object.assign(original, linked)
    if (Object.hasOwn(original, 'socket')) delete original.connected
    else original.connected = online
    room.players[room.players.indexOf(linked)] = original
  } else {
    original.id = 'display-'+crypto.randomUUID()
    original.watchOnly = true
    const displays = room.displays ??= []
    displays.push(original)
  }
  room.host = seat
  finishHandoff(room, original.id, profile)
}
