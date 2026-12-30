import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setup } from './devices.mjs'

const line = { color: '#17191e', size: 6, points: Array.from({ length: 2000 }, (_, i) => [i % 800, i % 600]) }

const pause = ms => new Promise(resolve => setTimeout(resolve, ms))

// The device keeps its connection open but stops reading from it. The
// operating system accepts a few drawings before it pushes back.
async function stopReading({ io, room }, device) {
  const { conn } = io.sockets.sockets.get(device.id)
  room.strokes = Array.from({ length: 400 }, () => line)
  device.io.engine.transport.ws.pause()
  for (let i = 0; i < 20 && conn.transport.writable; i++) {
    device.emit('sync')
    await pause(210)
  }
  assert.equal(conn.transport.writable, false)
  return conn
}

test('a device that stops reading cannot pile up drawings, and gets one when it catches up', async t => {
  const app = await setup(t, 'draw')
  const ari = await app.join('Ari')
  const conn = await stopReading(app, ari)
  for (let i = 0; i < 6; i++) {
    ari.emit('sync')
    await pause(210)
  }
  assert.ok(conn.writeBuffer.length <= 1, conn.writeBuffer.length + ' drawings are waiting')
  // Once it reads again, it still gets the latest drawing.
  app.room.strokes = [line]
  let latest
  ari.on('canvas', canvas => { latest = canvas })
  ari.io.engine.transport.ws.resume()
  await t.waitFor(() => assert.equal(latest?.length, 1), { interval: 3, timeout: 10_000 })
})

test('a device that never catches up is dropped, and the room carries on', async t => {
  const app = await setup(t, 'draw')
  const [ari, bo] = [await app.join('Ari'), await app.join('Bo')]
  await stopReading(app, ari)
  const stuck = app.io.sockets.sockets.get(ari.id)
  for (let i = 0; i < 300; i++) stuck.emit('state', {})
  await app.host.wait(r => r.players.some(p => p.name === 'Ari' && !p.connected))
  assert.equal(stuck.connected, false)
  await app.host.send('game', { game: 'quiz' })
  await bo.wait(r => r.game === 'quiz')
  ari.io.engine.transport.ws.terminate()
})
