import { randomInt } from './deal.mjs'
import { atLimit, clientKey, windowLimit } from './clients.mjs'
import { guard } from './contain.mjs'
import { check, TryLater } from './validation.mjs'

// Use the shared-screen layout, but never the host's seat, token or player.
export const screenSeat = Object.freeze({ id: 'host' })
const codeLifetime = 5 * 60_000
const reconnectWindow = 45_000

// A linked TV that dropped long enough ago for the host to hear about it.
const tvBlink = 5_000
export const tvAway = tv => !tv.socket && Date.now() - (tv.lostAt ?? 0) >= tvBlink

// Receiver tokens stay on the TV. A short code authorizes sending a room
// to an idle TV once. Knowing the code never grants access to the room.
export function attachScreens(io, roomState, randomHex, limits) {
  // A new connection or room must not bring a fresh set of guesses.
  const wrongPairings = windowLimit(limits.wrongPairings, 60_000)
  const pending = new Map()
  const screens = new Map()
  const attempts = new WeakMap()

  function clearCode(tv) {
    clearTimeout(tv.rotate)
    if (tv.code) pending.delete(tv.code)
    delete tv.code
  }

  function offer(tv) {
    let code
    do code = String(randomInt(1_000_000)).padStart(6, '0')
    while (pending.has(code))
    clearCode(tv)
    tv.code = code
    pending.set(code, tv)
    tv.expires = Date.now() + codeLifetime
    tv.rotate = setTimeout(() => guard('TV code', undefined, () => {
      offer(tv)
      tv.socket?.emit('tv:code', tv.code)
    }), codeLifetime).unref()
  }

  function release(tv, reason) {
    clearTimeout(tv.grace)
    clearCode(tv)
    screens.delete(tv.token)
    if (tv.room) delete tv.room.tv
    if (tv.socket) {
      delete tv.socket.data.tv
      tv.socket.emit('closed', reason)
    }
  }

  function expectReturn(tv) {
    tv.grace = setTimeout(() => guard('TV grace', tv.room, () => {
      const { room } = tv
      release(tv)
      if (room) updateHost(room)
    }), reconnectWindow).unref()
  }

  function updateHost(room) {
    room.host.socket?.emit('state', roomState(room, room.host))
  }

  function sync(tv) {
    const { room, socket } = tv
    socket.emit('state', roomState(room, screenSeat))
    if (room.game === 'draw') socket.emit('canvas', room.strokes)
  }

  function open(socket, data, ack) {
    check(!socket.data.session, 'Open the TV view on a separate screen.')
    let tv = socket.data.tv ?? screens.get(data?.token)
    if (!tv) {
      const client = clientKey(socket)
      check(screens.size < 2000, 'All screens are busy. Try again in a moment.')
      check(!atLimit(screens.values(), client, limits.screens), 'Too many TVs are open on this network. Close one first.')
      tv = { client, token: randomHex(24), close: reason => release(tv, reason) }
      screens.set(tv.token, tv)
      offer(tv)
    }
    if (tv.socket && tv.socket !== socket) {
      delete tv.socket.data.tv
      tv.socket.emit('closed', 'This TV opened in another tab.')
    }
    clearTimeout(tv.grace)
    socket.data.tvOnly = true
    socket.data.tv = tv
    const missed = tvAway(tv)
    tv.socket = socket
    if (missed && tv.room) updateHost(tv.room)
    ack({ ok: true, token: tv.token, linked: !!tv.room, code: tv.code })
    if (tv.room) sync(tv)
  }

  function prepareScreen(socket, code, existingRoom = undefined) {
    // Keep the attempt budget across host reconnects, and across room
    // changes on the same connection.
    const now = Date.now()
    const tv = pending.get(code)
    const available = tv?.socket?.connected && now < tv.expires
    const client = clientKey(socket)
    if (wrongPairings.blocked(client)) throw new TryLater('Too many attempts. Try again in a minute.')
    if (!available) wrongPairings.record(client)
    for (const key of existingRoom ? [socket, existingRoom] : [socket]) {
      let budget = attempts.get(key)
      if (!budget || now >= budget.until) {
        budget = { count: 0, until: now + 60_000 }
        attempts.set(key, budget)
      }
      check(budget.count < 6, 'Too many attempts. Try again in a minute.')
      if (!available) budget.count++
    }
    check(available, 'Code invalid or expired. Enter the six digits now on your TV.')
    // Used synchronously by both paths. A failed room creation leaves the
    // TV's code available. No host or TV credentials travel in the QR.
    return room => {
      clearCode(tv)
      room.tv?.close('The host switched to another TV.')
      room.tv = tv
      tv.room = room
    }
  }

  function pair(socket, data, ack) {
    const { room, seat } = socket.data.session ?? {}
    check(room && seat === room.host, 'Only the host can connect a TV.')
    const connect = prepareScreen(socket, data?.code, room)
    connect(room)
    const tv = room.tv
    ack({ ok: true })
    updateHost(room)
    sync(tv)
  }

  function stop(socket, _, ack) {
    const { room, seat } = socket.data.session ?? {}
    const tv = socket.data.tv ?? (room && seat === room.host && room.tv)
    check(tv, 'There’s no TV to disconnect.')
    release(tv, 'TV disconnected.')
    ack({ ok: true })
    if (tv.room) updateHost(tv.room)
  }

  io.on('connection', socket => {
    let since = 0, count = 0
    for (const [event, handler] of Object.entries({ 'tv:open': open, 'tv:pair': pair, 'tv:stop': stop })) {
      socket.on(event, (data, ack) => {
        if (typeof ack !== 'function') return
        guard(event, () => (socket.data.session ?? socket.data.tv)?.room, () => {
          if (Date.now() - since >= 1000) {
            since = Date.now()
            count = 0
          }
          check(++count <= 10, 'Please slow down and try again.')
          handler(socket, data, ack)
        }, ack)
      })
    }
    socket.on('disconnect', () => {
      const { tv } = socket.data
      if (!tv) return
      tv.socket = null
      tv.lostAt = Date.now()
      expectReturn(tv)
      // A reload is over before anyone needs to hear about it.
      setTimeout(() => guard('TV away', tv.room, () => {
        if (tv.room?.tv === tv && tvAway(tv)) updateHost(tv.room)
      }), tvBlink + 50).unref()
    })
  })
  io.httpServer?.once('close', () => {
    for (const tv of screens.values()) release(tv, 'The TV service closed.')
  })

  // Expect a TV that was showing this room before a restart.
  function adoptScreen(room, { token, client }) {
    const tv = { client, token, room, socket: null, close: reason => release(tv, reason) }
    screens.set(token, tv)
    room.tv = tv
    expectReturn(tv)
  }
  return { adoptScreen, prepareScreen }
}
