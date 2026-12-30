import { cleanText } from '../shared/input.mjs'
import { check } from './validation.mjs'

// A phone can run out of battery, or open the invite in a different browser,
// and lose the only key to its seat. A name alone never opens a seat, so
// someone holding the host controls has to recognize the person first.
const claims = new WeakMap()
const seats = room => [...room.players, ...(room.waiting ?? [])]
const away = seat => !!seat.token && !seat.socket && seat.connected !== true

/** Forget what this connection asked for. Returns the room if its host was still being asked. */
export function withdrawClaim(socket) {
  const { claim } = socket.data
  if (!claim) return
  delete socket.data.claim
  claims.delete(claim.seat)
  return claim.answer === undefined ? claim.room : undefined
}

/**
 * Look for an absent player with the name that a new phone is asking for.
 *
 * @returns {{ seat?: any, reply?: { ok: false, error?: string, away?: true, asking?: true }, asked?: boolean }}
 */
export function claimSeat(room, socket, action) {
  const name = cleanText(action.name, 16).toLowerCase()
  const seat = !room.sharedPhone && name ? seats(room).find(p => p.token !== null && p.name.toLowerCase() === name) : undefined
  // The same phone retrying a lost reply still has its receipt.
  if (!seat || !away(seat) || (seat.joinReceipt?.id === action.attempt && seat.joinReceipt?.until > Date.now())) return {}
  const claim = claims.get(seat)
  const mine = claim?.socket === socket
  if (mine && claim.answer === true) {
    withdrawClaim(socket)
    return { seat }
  }
  if (mine && claim.answer === false) {
    withdrawClaim(socket)
    socket.data.refusedSeat = seat.id
  }
  check(socket.data.refusedSeat !== seat.id, 'The host didn’t let you back in. Join with another name.')
  if (action.back !== true) {
    return { reply: { ok: false, away: true, error: 'That name is taken. Try another.' } }
  }
  check(mine || !claim, 'Someone is already asking for that spot.')
  if (!mine) {
    withdrawClaim(socket)
    socket.data.claim = { room, seat, socket }
    claims.set(seat, socket.data.claim)
  }
  return { reply: { ok: false, asking: true }, asked: !mine }
}

export function pendingClaims(room) {
  return seats(room).filter(p => away(p) && claims.has(p) && claims.get(p).answer === undefined)
    .map(({ id, name, avatar }) => ({ id, name, avatar }))
}

export function answerClaim(room, { id, allow }) {
  check(typeof allow === 'boolean', 'Choose whether to let them back in.')
  const seat = seats(room).find(p => p.id === id)
  const claim = seat && away(seat) ? claims.get(seat) : undefined
  check(claim && claim.answer === undefined, 'That phone has stopped asking.')
  claim.answer = allow
}
