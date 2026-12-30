import { check } from './validation.mjs'

// Long enough to restart a laptop's Wi-Fi or lock and unlock a phone.
export const hostGrace = 40_000

// A blink of the connection isn't worth a mention.
export const hostBlink = 5_000

/**
 * Nobody can move the game along while the host is offline, so let a player
 * offer to. In Spotted, every phone is meant to be asleep.
 */
export const hostAway = (room, now = Date.now()) => hostGone(room, hostGrace, now)
export const hostOffline = (room, now = Date.now()) => hostGone(room, hostBlink, now)

const hostGone = (room, wait, now) => Object.hasOwn(room.host, 'socket') && !room.host.socket &&
  !room.sharedPhone && !(room.game === 'spotted' && room.phase === 'play') && !!room.host.seenAt && now - room.host.seenAt >= wait

/**
 * Give a player the host's controls. They keep their own seat, score and
 * phone. A host who was playing carries on as an ordinary player, and a shared
 * screen makes way, because the phones can show the whole game.
 *
 * Each browser keeps the key it already holds, so nobody has to join again.
 */
export function handHosting(room, heir) {
  const { host } = room
  check(!room.sharedPhone, 'This game is sharing one phone.')
  check(heir && room.players.includes(heir) && heir.token && heir.socket, 'Choose a connected player.')
  const former = room.players.find(p => p.id === host.playerId)
  if (former) {
    former.token = host.token
    former.socket = host.socket
    delete former.connected
    if (host.socket) host.socket.data.session.seat = former
    else former.seenAt = host.seenAt ?? Date.now()
  }
  clearTimeout(heir.grace)
  delete heir.resting
  Object.assign(host, { token: heir.token, socket: heir.socket, playerId: heir.id })
  host.socket.data.session.seat = host
  delete host.seenAt
  delete heir.token
  delete heir.socket
  delete heir.seenAt
  heir.connected = true
  room.remote = heir.id
  return former
}
