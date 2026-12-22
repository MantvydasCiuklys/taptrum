import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as path } from 'node:path'
import { test } from 'node:test'
import { takeRooms, writeRooms } from '../server/handover.mjs'
import { serve, setup } from './devices.mjs'

function folder(t) {
  const dir = mkdtempSync(path(tmpdir(), 'taptrum-'))
  t.after(() => rmSync(dir, { recursive: true }))
  return dir
}

// Hand the rooms to a second server through the file, as a deployment does.
async function deploy(t, live) {
  const dir = folder(t)
  writeRooms(dir, live.save())
  const saved = takeRooms(dir)
  const next = await serve(t)
  next.restore(saved.rooms, saved.savedAt)
  return next
}

test('a deployment pauses the game, and everyone comes back to their own seat', async t => {
  const live = await setup(t, 'quiz')
  const phones = [await live.join('Ari'), await live.join('Bo')]
  await live.host.send('start')
  await Promise.all(phones.map(p => p.wait(r => r.phase === 'play')))
  await phones[0].answer(1)
  const { prompt, me } = phones[0].view

  const next = await deploy(t, live)
  const host = next.device()
  await host.send('resume', { code: live.code, token: live.token })
  const paused = await host.wait(r => r.pausedMs > 0)
  assert.equal(paused.prompt, prompt)
  assert.deepEqual(paused.players.map(p => p.connected), [false, false])
  const back = []
  for (const phone of phones) {
    const device = next.device()
    await device.send('resume', phone.credentials)
    back.push(device)
  }
  await host.wait(r => r.players.every(p => p.connected))
  assert.equal(back[0].view.me, me)
  assert.equal(back[0].view.answer, 1, 'Answers survive')
  await host.send('unpause')
  await back[1].wait(r => !r.pausedMs)
  await back[1].answer(0)
  await host.wait(r => r.phase === 'reveal')
})

test('a TV keeps showing its room after a deployment', async t => {
  const live = await setup(t, 'quiz')
  await live.join('Ari')
  const tv = live.device()
  const { token, code } = await tv.timeout(5000).emitWithAck('tv:open', {})
  assert.equal((await live.host.timeout(5000).emitWithAck('tv:pair', { code })).ok, true)
  const next = await deploy(t, live)
  const again = next.device()
  const reply = await again.timeout(5000).emitWithAck('tv:open', { token })
  assert.deepEqual([reply.ok, reply.linked], [true, true])
  assert.equal((await again.wait(r => r.phase === 'lobby')).code, live.code)
})

test('photos are never saved, so that game returns to the lobby', async t => {
  const live = await setup(t, 'photo')
  for (const name of ['Ari', 'Bo', 'Cam']) await live.join(name)
  await live.host.send('start')
  await live.host.wait(r => r.phase === 'play')
  const next = await deploy(t, live)
  assert.equal(next.rooms.get(live.code).phase, 'lobby')
  assert.equal(next.rooms.get(live.code).players.length, 3)
})

test('one unreadable room does not take the others with it', async t => {
  const live = await setup(t, 'quiz')
  const reports = t.mock.method(console, 'error', () => {})
  const next = await serve(t)
  next.restore(['{"code":"BCDF"}', 'nonsense', ...live.save()], Date.now())
  assert.deepEqual([...next.rooms.keys()], [live.code])
  assert.equal(reports.mock.callCount(), 2)
})

test('the file is private, read once, and ignored when it is old', t => {
  const dir = folder(t)
  const file = path(dir, 'open-rooms.json')
  assert.equal(takeRooms(dir), null)
  writeRooms(dir, ['a'])
  assert.equal(statSync(file).mode & 0o777, 0o600)
  assert.deepEqual(takeRooms(dir)?.rooms, ['a'])
  assert.equal(existsSync(file), false)
  writeRooms(dir, ['a'], Date.now() - 11 * 60_000)
  assert.equal(takeRooms(dir), null)
  assert.equal(existsSync(file), false)
})
