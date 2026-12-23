import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { Server } from 'socket.io'
import { io } from 'socket.io-client'
import { retryQuickly } from '../src/reconnect.ts'

test('a device gives up quickly on a server that hangs while it restarts', async t => {
  const http = createServer()
  let restarting = false
  let hung = 0
  const server = new Server(http, { serveClient: false })
  // Take the request like the proxy does, and never answer it.
  const [answer] = http.listeners('request')
  http.removeListener('request', answer)
  http.on('request', (request, response) => {
    if (restarting) hung++
    else answer(request, response)
  })
  await new Promise(done => http.listen(0, done))
  const socket = retryQuickly(io('http://localhost:' + http.address().port, { reconnectionDelay: 50, reconnectionDelayMax: 100 }))
  t.after(async () => {
    socket.disconnect()
    http.closeAllConnections()
    await server.close()
  })
  await new Promise(done => socket.once('connect', done))
  // A session closed halfway through the switch to WebSocket is only missed
  // after 45 seconds. A real restart drops every connection at once.
  const { engine } = socket.io
  if (engine.transport.name !== 'websocket') await new Promise(done => engine.once('upgrade', done))
  restarting = true
  const lost = new Promise(done => socket.once('disconnect', done))
  for (const { conn } of server.sockets.sockets.values()) conn.close(true)
  await lost
  const started = Date.now()
  setTimeout(() => { restarting = false }, 1000)
  await new Promise(done => socket.once('connect', done))
  assert.ok(hung >= 1, 'the first try hangs')
  assert.ok(Date.now() - started < 6000, 'the next try gets through')
})

test('a device that has not connected yet gets time for a slow network', () => {
  const limits = []
  const io = Object.assign(new EventEmitter(), { timeout: ms => limits.push(ms) })
  retryQuickly({ io })
  io.emit('reconnect_attempt', 1)
  io.emit('open')
  io.emit('reconnect_attempt', 1)
  io.emit('reconnect_attempt', 4)
  assert.deepEqual(limits, [20000, 4000, 20000])
})
