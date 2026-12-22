import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { Server } from 'socket.io'
import { io as connect } from 'socket.io-client'
import { venue } from '../server/clients.mjs'
import { attachRooms } from '../server/sockets.mjs'

// Each device has its own connection and sees only its own server projection.
export async function serve(t, limits) {
  const server = createServer()
  // Keep the transport alive while the game clock jumps past room expiration.
  const io = new Server(server, { pingInterval: 30 * 60_000 })
  const live = attachRooms(io, { ...venue, ...limits })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const clients = []
  t.after(async () => {
    const closing = clients.filter(p => p.connected).map(p => once(p.io.engine.transport.ws, 'close'))
    for (const socket of clients) socket.disconnect()
    await io.close()
    await Promise.all(closing)
  })

  function device(extraHeaders) {
    const socket = connect(`http://127.0.0.1:${server.address().port}`, {
      forceNew: true, reconnection: false, transports: ['websocket'], extraHeaders,
    })
    clients.push(socket)
    socket.on('state', view => { socket.view = view })
    socket.act = (type, data) => socket.timeout(10_000).emitWithAck('action', { type, ...data })
    socket.wait = async predicate => {
      await t.waitFor(() => assert.ok(socket.view && predicate(socket.view)), { interval: 3, timeout: 10_000 })
      return socket.view
    }
    socket.send = async (type, data) => {
      const reply = await socket.act(type, data)
      assert.equal(reply.ok, true, reply.error)
      return reply
    }
    socket.answer = value => socket.send('answer', { round: socket.view.round, value })
    return socket
  }
  return { ...live, io, device }
}

export async function setup(t, game, limits) {
  const { device, rooms, ...live } = await serve(t, limits)
  const host = device()
  const { code, token } = await host.send('create', { game })
  await host.wait(r => r.phase === 'lobby')
  async function join(name) {
    const p = device()
    p.credentials = await p.send('join', { code: code.toLowerCase(), name, avatar: 0 })
    await p.wait(r => r.me !== 'host')
    return p
  }
  return { ...live, host, code, token, device, join, rooms, room: rooms.get(code) }
}
