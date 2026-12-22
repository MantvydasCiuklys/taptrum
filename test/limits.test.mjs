import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'
import { atLimit, clientKey, venue, windowLimit } from '../server/clients.mjs'
import { setup } from './devices.mjs'

const from = (address, headers = {}) => ({ handshake: { address, headers } })

test('clients are told apart by address, and by the proxy header only on Railway', () => {
  const spoofed = { 'x-real-ip': '203.0.113.9' }
  assert.equal(clientKey(from('192.168.1.20', spoofed), {}), '192.168.1.20')
  assert.equal(clientKey(from('10.0.0.1', spoofed), { RAILWAY_SERVICE_ID: 'x' }), '203.0.113.9')
  assert.equal(clientKey(from('10.0.0.1'), { RAILWAY_SERVICE_ID: 'x' }), '10.0.0.1')
  const doubled = { 'x-real-ip': '198.51.100.7, 203.0.113.9' }
  assert.equal(clientKey(from('10.0.0.1', doubled), { RAILWAY_SERVICE_ID: 'x' }), '10.0.0.1')
  assert.equal(clientKey(from('::ffff:192.168.1.20'), {}), '192.168.1.20')
})

test('an IPv6 household shares one key however its addresses are written', () => {
  const key = address => clientKey(from(address), {})
  assert.equal(key('2001:db8:1:2::1'), key('2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd'))
  assert.notEqual(key('2001:db8:1:2::1'), key('2001:db8:1:3::1'))
  assert.equal(key('::1'), key('0:0:0:0:0:0:0:1'))
})

test('a larger IPv6 network gets more places, but not a fresh limit for every home', () => {
  const homes = count => Array.from({ length: count }, (_, i) => ({ client: '2001:db8:1:' + i.toString(16) }))
  assert.equal(atLimit(homes(1), '2001:db8:1:0', 2), false)
  assert.equal(atLimit([...homes(1), ...homes(1)], '2001:db8:1:0', 2), true)
  assert.equal(atLimit(homes(9), '2001:db8:1:ffff', 2), false)
  assert.equal(atLimit(homes(10), '2001:db8:1:ffff', 2), true)
  assert.equal(atLimit(homes(10), '2001:db8:2:0', 2), false)
})

test('failures are forgotten after their window', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 })
  const limit = windowLimit(2, 60_000)
  limit.record('a')
  assert.equal(limit.blocked('a'), false)
  limit.record('a')
  assert.equal(limit.blocked('a'), true)
  assert.equal(limit.blocked('b'), false)
  t.mock.timers.tick(60_000)
  assert.equal(limit.blocked('a'), false)
  limit.record('b')
  assert.equal(limit.size(), 1)
})

test('one client cannot use up every room, and closing a room frees its place', async t => {
  const { host, device } = await setup(t, 'quiz')
  const hosts = await Promise.all(Array.from({ length: venue.rooms - 1 }, async () => {
    const socket = device()
    await socket.send('create', { game: 'quiz' })
    return socket
  }))
  const extra = device()
  const refused = await extra.act('create', { game: 'quiz' })
  assert.equal(refused.ok, false)
  assert.match(refused.error, /too many rooms/i)
  await hosts[0].send('end')
  await extra.send('create', { game: 'quiz' })
  assert.equal(host.view.phase, 'lobby')
})

test('an abandoned empty room makes way at the limit, but never one with players', async t => {
  const { host, token, code, rooms, device, join } = await setup(t, 'quiz', { rooms: 2 })
  await join('Ari')
  host.disconnect()
  const empty = device()
  const abandoned = await empty.send('create', { game: 'quiz' })
  const next = device()
  assert.equal((await next.act('create', { game: 'quiz' })).ok, false)
  empty.disconnect()
  await t.waitFor(() => assert.ok(!rooms.get(abandoned.code).host.socket), { interval: 3, timeout: 10_000 })
  await next.send('create', { game: 'quiz' })
  assert.equal(rooms.has(abandoned.code), false)
  await device().send('resume', { code, token })
})

test('one network can only open so many connections and send so many actions', async t => {
  const { host, device, join } = await setup(t, 'quiz', { connections: 3, actionsPerSecond: 12 })
  const ari = await join('Ari')
  const spare = device()
  await once(spare, 'connect')
  await once(device(), 'disconnect')
  spare.disconnect()
  await new Promise(resolve => setTimeout(resolve, 1000))
  const replies = await Promise.all(Array.from({ length: 20 }, () => ari.act('unknown')))
  assert.ok(replies.some(reply => /slow down/i.test(reply.error) && reply.retry))
  await new Promise(resolve => setTimeout(resolve, 1000))
  await host.send('game', { game: 'draw' })
})

test('guessing TV codes stops across new connections and rooms', async t => {
  const { host, device } = await setup(t, 'quiz', { wrongPairings: 3 })
  const tv = device()
  const { code } = await tv.timeout(10_000).emitWithAck('tv:open', {})
  const wrong = code === '000000' ? '000001' : '000000'
  for (let i = 0; i < 3; i++) {
    const guesser = device()
    await guesser.send('create', { game: 'quiz' })
    assert.match((await guesser.timeout(10_000).emitWithAck('tv:pair', { code: wrong })).error, /invalid or expired/i)
  }
  assert.match((await host.timeout(10_000).emitWithAck('tv:pair', { code })).error, /too many attempts/i)
})

// Each connection can send 30 actions a second, so spread the attempts out. Vowels never appear in a real code.
async function repeat(device, count, type, data) {
  const batches = Array.from({ length: Math.ceil(count / 20) }, (_, i) => Math.min(20, count - i * 20))
  const replies = await Promise.all(batches.map(size => {
    const socket = device()
    return Promise.all(Array.from({ length: size }, () => socket.act(type, { code: 'AEIO', ...data })))
  }))
  return replies.flat()
}

test('guessing room codes is slowed down, but everyone already in a room can play and reconnect', async t => {
  const { host, code, token, device, join } = await setup(t, 'quiz')
  const ari = await join('Ari')
  const guest = { name: 'Eve', avatar: 1 }
  await repeat(device, 40, 'join', guest)
  const blocked = await device().act('join', { code, ...guest })
  assert.match(blocked.error, /too many attempts/i)
  await host.send('start')
  await ari.wait(r => r.phase === 'play')
  await ari.answer(0)
  // A phone that wakes up on the same Wi-Fi gets its seat back, and so does the host.
  ari.disconnect()
  host.disconnect()
  await device().send('resume', ari.credentials)
  await device().send('resume', { code, token })
})

test('phones looking for a room that ended do not stop anyone joining the next one', async t => {
  const { device, join } = await setup(t, 'quiz')
  const replies = await repeat(device, 240, 'resume', { token: 'f'.repeat(48) })
  assert.ok(replies.every(reply => /room not found/i.test(reply.error)))
  // Asking endlessly would reveal which rooms are open, so that has its own limit.
  // The reply says to retry, so a phone keeps its seat until it gets a definite answer.
  const [refused] = await repeat(device, 1, 'resume', { token: 'f'.repeat(48) })
  assert.match(refused.error, /too many attempts/i)
  assert.equal(refused.retry, true)
  await join('Ari')
})
