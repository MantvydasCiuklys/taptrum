import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'
import { setup } from './devices.mjs'

test('the host can let a player back in from another phone, with their score', async t => {
  const { host, code, device, join, room } = await setup(t, 'quiz')
  const a = await join('Ari')
  const b = await join('Bo')
  await host.send('start')
  await a.wait(r => r.phase === 'play')
  const seat = room.players.find(p => p.name === 'Ari')
  seat.score = 700
  const other = device()
  const ask = data => other.act('join', { code, name: 'ari', avatar: 3, ...data })
  // A name that is in use can't be claimed.
  const taken = await ask({ back: true })
  assert.deepEqual([taken.ok, taken.asking, taken.away], [false, undefined, undefined])
  a.disconnect()
  await host.wait(r => r.players.some(p => p.name === 'Ari' && !p.connected))
  assert.equal((await ask()).away, true)
  assert.equal(host.view.returning, undefined)
  assert.equal((await ask({ back: true })).asking, true)
  const { returning } = await host.wait(r => r.returning)
  assert.deepEqual(returning, [{ id: seat.id, name: 'Ari', avatar: seat.avatar }])
  assert.equal(b.view.returning, undefined)
  // Nobody else can answer, or push in.
  assert.equal((await b.act('letBack', { id: seat.id, allow: true })).ok, false)
  assert.equal((await device().act('join', { code, name: 'Ari', avatar: 3, back: true })).ok, false)
  // A host may pause the game while this is sorted out.
  await host.send('pause')
  await host.send('letBack', { id: seat.id, allow: true })
  const reply = await ask({ back: true })
  assert.equal(reply.ok, true)
  assert.notEqual(reply.token, a.credentials.token)
  const view = await other.wait(r => r.me === seat.id)
  assert.equal(view.players.find(p => p.id === seat.id).score, 700)
  assert.equal(view.players.length, 2)
  await host.wait(r => !r.returning)
  const old = device()
  assert.equal((await old.act('resume', a.credentials)).ok, false)
})

test('a refused or abandoned request leaves the seat alone', async t => {
  const { host, code, device, join, room } = await setup(t, 'quiz')
  const a = await join('Ari')
  await join('Bo')
  await host.send('start')
  await a.wait(r => r.phase === 'play')
  a.disconnect()
  await host.wait(r => r.players.some(p => !p.connected))
  const { id } = room.players.find(p => p.name === 'Ari')
  const ask = phone => phone.act('join', { code, name: 'Ari', avatar: 3, back: true })
  const first = device()
  await ask(first)
  await host.wait(r => r.returning)
  first.disconnect()
  await host.wait(r => !r.returning)
  assert.equal((await host.act('letBack', { id, allow: true })).ok, false)
  const second = device()
  await ask(second)
  await host.wait(r => r.returning)
  await host.send('letBack', { id, allow: false })
  await host.wait(r => !r.returning)
  assert.match((await ask(second)).error, /another name/)
  assert.match((await ask(second)).error, /another name/)
  assert.equal(host.view.returning, undefined)
  // The original phone still opens its seat.
  const back = device()
  const state = once(back, 'state')
  await back.send('resume', a.credentials)
  await state
  assert.equal(back.view.me, id)
})
