import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'
import { inspect } from 'node:util'
import { registry } from '../server/registry.mjs'
import { setup } from './devices.mjs'

// Break one hook of one game for the length of a test and collect the reports.
function sabotage(t, game, hook) {
  const original = registry[game][hook]
  registry[game][hook] = () => { throw new TypeError('Broken ' + game + ' ' + hook) }
  t.after(() => { registry[game][hook] = original })
  return t.mock.method(console, 'error', () => {})
}

test('a broken answer handler reports the error, answers the phone and keeps the round running', async t => {
  const { host, join } = await setup(t, 'dilemma')
  const [ari, bo, cam] = [await join('Ari'), await join('Bo'), await join('Cam')]
  await host.send('start')
  await ari.wait(r => r.phase === 'play')
  const reports = sabotage(t, 'dilemma', 'submit')
  const reply = await ari.act('answer', { round: 1, value: 0 })
  assert.deepEqual(reply, { ok: false, error: 'Something went wrong. Please try again.', retry: true })
  assert.equal(reports.mock.callCount(), 1)
  assert.equal(host.view.phase, 'play')
  registry.dilemma.submit = () => {}
  await Promise.all([ari.answer(0), bo.answer(1), cam.answer(1)])
  await host.wait(r => r.phase === 'reveal')
})

test('error reports leave out codes, names, tokens and answers', async t => {
  const { host, code, token, join } = await setup(t, 'dilemma')
  const [ari] = [await join('Ariadne'), await join('Bo'), await join('Cam')]
  await host.send('start')
  await ari.wait(r => r.phase === 'play')
  const reports = sabotage(t, 'dilemma', 'submit')
  // Node quotes the value in errors like this one.
  registry.dilemma.submit = (_room, _player, value) => { value.stage = 'vote' }
  await ari.act('answer', { round: 1, value: 'private words' })
  const text = reports.mock.calls.flatMap(call => call.arguments).map(value => inspect(value, { depth: null })).join(' ')
  assert.match(text, /dilemma/)
  for (const secret of [code, token, ari.credentials.token, 'Ariadne', 'private words']) assert.ok(!text.includes(secret))
})

test('a round that cannot be dealt returns that room to the lobby and leaves other rooms alone', async t => {
  const { host, device, join } = await setup(t, 'atlas')
  await join('Ari')
  const other = device()
  await other.send('create', { game: 'quiz' })
  const neighbour = device()
  await neighbour.send('join', { code: (await other.wait(r => r.phase === 'lobby')).code, name: 'Cleo', avatar: 1 })
  await other.send('start')
  const { prompt } = await neighbour.wait(r => r.phase === 'play')

  sabotage(t, 'atlas', 'deal')
  assert.equal((await host.act('start')).ok, false)
  await host.wait(r => r.phase === 'lobby')
  await host.send('game', { game: 'estimate' })
  await host.send('start')
  await host.wait(r => r.phase === 'play' && r.game === 'estimate')
  assert.equal(neighbour.view.prompt, prompt)
  await neighbour.answer(0)
  await other.wait(r => r.phase === 'reveal')
})

test('a round nobody can be shown returns the room to the lobby', async t => {
  const { host, room, join } = await setup(t, 'atlas')
  await join('Ari')
  const reports = sabotage(t, 'atlas', 'detail')
  await host.act('start')
  // Read the server's own room. The host's screen still shows the old lobby either way.
  assert.equal(room.phase, 'lobby')
  assert.ok(reports.mock.callCount() > 0)
})

test('someone joining a board that cannot be shown returns the room to the lobby', async t => {
  const { host, room, join, device } = await setup(t, 'mosaic')
  await join('Ari')
  await host.send('start')
  await host.wait(r => r.phase === 'play')
  sabotage(t, 'mosaic', 'view')
  await device().act('join', { code: room.code, name: 'Bo', avatar: 1 })
  assert.equal(room.phase, 'lobby')
})

test('an error before the deadline keeps the clock running, so the round cannot freeze', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: Date.now() })
  const { host, room, join } = await setup(t, 'readroom')
  const players = [await join('Ari'), await join('Bo'), await join('Cleo')]
  await host.send('start')
  await Promise.all(players.map(p => p.wait(r => r.phase === 'play')))
  sabotage(t, 'readroom', 'ballot')
  // The last answer opens the next stage early, and that fails.
  for (const p of players) await p.act('answer', { round: 1, stage: 'raise', value: 1 })
  assert.equal(room.phase, 'play')
  t.mock.timers.tick(room.endAt - Date.now())
  assert.equal(room.phase, 'lobby')
})

test('a deadline that fails to score still shows the result and the game goes on', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: Date.now() })
  const { host, join } = await setup(t, 'estimate')
  await join('Ari')
  await host.send('start')
  await host.wait(r => r.phase === 'play')
  const reports = sabotage(t, 'estimate', 'score')
  t.mock.timers.tick(host.view.endAt - host.view.serverNow)
  await host.wait(r => r.phase === 'reveal')
  assert.equal(reports.mock.callCount(), 1)
  await host.send('next')
  await host.wait(r => r.phase === 'play' && r.round === 2)
})

test('a deadline that cannot open the next stage returns the room to the lobby', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: Date.now() })
  const { host, join } = await setup(t, 'readroom')
  for (const name of ['Ari', 'Bo', 'Cleo']) await join(name)
  await host.send('start')
  await host.wait(r => r.phase === 'play')
  sabotage(t, 'readroom', 'ballot')
  t.mock.timers.tick(host.view.endAt - host.view.serverNow)
  await host.wait(r => r.phase === 'lobby')
})

test('a room that cannot even return to the lobby closes with an explanation', async t => {
  const { host, rooms, room, join } = await setup(t, 'dilemma')
  const ari = await join('Ari')
  await join('Bo')
  await join('Cam')
  await host.send('start')
  await ari.wait(r => r.phase === 'play')
  sabotage(t, 'dilemma', 'submit')
  const closed = once(ari, 'closed')
  Object.defineProperty(room, 'round', { get() { throw new TypeError('Unreadable room') } })
  await ari.act('answer', { round: 1, value: 0 })
  assert.match((await closed)[0], /open a new room/i)
  assert.equal(rooms.size, 0)
})

test('a screen that breaks is reported once per connection, without anything a phone could slip in', async t => {
  const { host, code, join } = await setup(t, 'dilemma')
  const [ari, bo] = [await join('Ariadne'), await join('Bo'), await join('Cam')]
  const reports = t.mock.method(console, 'error', () => {})
  ari.emit('broken', { name: 'TypeError', lines: ['Room-abc123.js:10:2045', 'Ariadne says hi\nTaptrum', code, 7] })
  ari.emit('broken', { name: 'TypeError', lines: [] })
  bo.emit('broken', { name: 'private words', lines: 'nope' })
  bo.emit('broken', null)
  bo.emit('broken', { name: { toString: null } })
  // Moves on one connection arrive in order, so both reports are in.
  await Promise.all([ari, bo].map(phone => phone.act('answer', { round: 1, value: 0 })))
  await host.send('start')
  assert.deepEqual(reports.mock.calls.map(call => call.arguments[0]).sort(), [
    'Broken screen: dilemma · lobby\nError',
    'Broken screen: dilemma · lobby\nTypeError\n    at Room-abc123.js:10:2045',
  ])
})
