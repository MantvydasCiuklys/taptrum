import { randomInt } from './deal.mjs'
import { check, InvalidAction } from './validation.mjs'

// Use the shared-screen layout, but never the host's seat, token or player.
export const screenSeat = Object.freeze({ id: 'host' })
const codeLifetime = 5 * 60_000
const reconnectWindow = 45_000

// Receiver tokens stay on the TV. A short code authorizes sending a room
// to an idle TV once. Knowing the code never grants access to the room.
export function attachScreens(io, roomState, randomHex) {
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
    tv.rotate = setTimeout(() => {
      offer(tv)
      tv.socket?.emit('tv:code', tv.code)
    }, codeLifetime).unref()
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
      check(screens.size < 2000, 'All screens are busy. Try again in a moment.')
      tv = { token: randomHex(24), close: reason => release(tv, reason) }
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
    tv.socket = socket
    ack({ ok: true, token: tv.token, linked: !!tv.room, code: tv.code })
    if (tv.room) sync(tv)
  }

  function pair(socket, data, ack) {
    const { room, seat } = socket.data.session ?? {}
    check(room && seat === room.host, 'Only the host can connect a TV.')
    // Keep the attempt budget across host reconnects, and across room
    // changes on the same connection.
    const now = Date.now()
    const tv = pending.get(data?.code)
    const available = tv?.socket?.connected && now < tv.expires
    for (const key of [socket, room]) {
      let budget = attempts.get(key)
      if (!budget || now >= budget.until) {
        budget = { count: 0, until: now + 60_000 }
        attempts.set(key, budget)
      }
      check(budget.count < 6, 'Too many attempts. Try again in a minute.')
      if (!available) budget.count++
    }
    check(available, 'Code invalid or expired. Enter the six digits now on your TV.')
    clearCode(tv)
    room.tv?.close('The host switched to another TV.')
    room.tv = tv
    tv.room = room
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
    for (const [event, handler] of [['tv:open', open], ['tv:pair', pair], ['tv:stop', stop]]) {
      socket.on(event, (data, ack) => {
        if (typeof ack !== 'function') return
        try {
          if (Date.now() - since >= 1000) {
            since = Date.now()
            count = 0
          }
          check(++count <= 10, 'Please slow down and try again.')
          handler(socket, data, ack)
        } catch (error) {
          if (!(error instanceof InvalidAction)) throw error
          ack({ ok: false, error: error.message })
        }
      })
    }
    socket.on('disconnect', () => {
      const { tv } = socket.data
      if (!tv) return
      tv.socket = null
      tv.grace = setTimeout(() => {
        release(tv)
        if (tv.room) updateHost(tv.room)
      }, reconnectWindow).unref()
    })
  })
  io.httpServer?.once('close', () => {
    for (const tv of screens.values()) release(tv, 'The TV service closed.')
  })
}
