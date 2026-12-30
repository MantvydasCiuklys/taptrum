import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose'
import { accountCheck, accountIssuer } from '../server/accounts.mjs'
import { groupRoutes, noteResult } from '../server/groups.mjs'
import { recordGame } from '../server/night.mjs'
import { createRoom, joinPlayer, roomState } from '../server/rooms.mjs'
import { openGroups } from '../server/storage.mjs'
import { keepUnused, nightGap, openStore } from '../server/store.mjs'
import { setup } from './devices.mjs'

function folder(t) {
  const path = mkdtempSync(join(tmpdir(), 'taptrum-'))
  t.after(() => rmSync(path, { recursive: true, force: true }))
  return path
}

// Real rooms and real HTTP, without sockets. Restarting keeps only the file.
async function site(t, path = folder(t)) {
  const store = openGroups({ DATA_DIR: path })
  const rooms = new Map()
  const handle = groupRoutes({ store, rooms, account: async token => token })
  const server = createServer(handle)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  let open = true
  const stop = async () => {
    if (!open) return
    open = false
    server.closeAllConnections()
    server.close()
    store.close()
  }
  t.after(stop)

  async function call(action, body, { as, cookie, headers } = {}) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/groups/${action}`, {
      method: 'POST', body: JSON.stringify(body ?? {}),
      headers: { 'Content-Type': 'application/json', ...(as && { Authorization: 'Bearer ' + as }), ...(cookie && { Cookie: cookie }), ...headers },
    })
    const set = response.headers.get('set-cookie')
    return { status: response.status, set, cookie: set?.split(';')[0], ...await response.json() }
  }
  function room(...names) {
    const made = createRoom('quiz')
    made.recorded = result => noteResult(store, made, result)
    rooms.set(made.code, made)
    const seats = names.map(name => Object.assign(joinPlayer(made, { type: 'join', name, avatar: 1 }), { connected: true }))
    let games = 0
    return {
      room: made, seats, host: { code: made.code, token: made.host.token },
      key: seat => ({ code: made.code, token: seat.token }),
      play(...scores) {
        made.gameInstance = made.code + made.host.token.slice(0, 8) + games++
        made.players.forEach((p, i) => { p.score = scores[i] ?? 0 })
        recordGame(made)
      },
    }
  }
  const table = async night => Object.fromEntries((await call('standings', night.host)).standings
    .map(({ name, wins, games, nights }) => [name, [wins, games, nights]]))
  return { store, call, room, table, stop, path }
}

test('wins carry over to another night after a restart, and phones are recognized without an account', async t => {
  const first = await site(t)
  const one = first.room('Ana', 'Ben')
  one.play(3, 1)
  one.play(2, 2)
  const { group } = await first.call('save', { ...one.host, name: 'Friday crew' }, { as: 'host-1' })
  assert.deepEqual(await first.table(one), { Ana: [2, 2, 1], Ben: [1, 2, 1] })
  one.play(0, 5)
  assert.deepEqual(await first.table(one), { Ana: [2, 3, 1], Ben: [2, 3, 1] })
  const ana = await first.call('member', { ...one.key(one.seats[0]), choice: 'new' })
  assert.match(ana.set, /HttpOnly; SameSite=Lax/)
  await first.stop()

  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 7 * 24 * 60 * 60_000 })
  const second = await site(t, first.path)
  const two = second.room('Ana', 'Benny')
  assert.deepEqual((await second.call('list', {}, { as: 'host-1' })).groups.map(g => g.name), ['Friday crew'])
  assert.equal((await second.call('open', { ...two.host, group: group.id }, { as: 'host-1' })).ok, true)
  const back = await second.call('member', two.key(two.seats[0]), { cookie: ana.cookie })
  assert.equal(back.member, ana.member)
  // A new phone with another name is asked, and can't take a name in use.
  const asked = await second.call('member', two.key(two.seats[1]))
  assert.deepEqual(asked.members.map(m => m.name), ['Ben'])
  assert.equal(asked.set, null)
  assert.equal((await second.call('member', { ...two.key(two.seats[1]), choice: ana.member })).ok, false)
  // Wins from before the choice move to the chosen name.
  two.play(0, 4)
  assert.deepEqual((await second.table(two)).Benny, [1, 1, 1])
  await second.call('member', { ...two.key(two.seats[1]), choice: asked.members[0].id })
  assert.deepEqual(await second.table(two), { Ana: [2, 4, 2], Ben: [3, 4, 2] })
})

test('a borrowed phone is asked who is playing', async t => {
  const s = await site(t)
  const one = s.room('Ana', 'Ben')
  const { group } = await s.call('save', { ...one.host, name: 'Crew' }, { as: 'h' })
  const phone = await s.call('member', { ...one.key(one.seats[0]), choice: 'new' })
  const two = s.room('Cleo', 'Ben')
  await s.call('open', { ...two.host, group: group.id }, { as: 'h' })
  const reply = await s.call('member', two.key(two.seats[0]), { cookie: phone.cookie })
  assert.equal(reply.member, undefined)
  assert.equal(reply.suggested, phone.member)
})

test('only the signed-in owner can use a group, and only from their own room', async t => {
  const s = await site(t)
  const night = s.room('Ana', 'Ben')
  const guest = night.key(night.seats[0])
  assert.equal((await s.call('list')).ok, false)
  assert.equal((await s.call('save', { ...guest, name: 'Mine' }, { as: 'a' })).ok, false)
  assert.equal((await s.call('save', { ...night.host, name: ' ' }, { as: 'a' })).ok, false)
  const { group } = await s.call('save', { ...night.host, name: 'Crew' }, { as: 'a' })
  const other = s.room('Cy', 'Di')
  assert.equal((await s.call('open', { ...other.host, group: group.id }, { as: 'b' })).ok, false)
  assert.equal((await s.call('delete', { group: group.id }, { as: 'b' })).ok, false)
  assert.equal((await s.call('standings', other.host)).ok, false)
  assert.equal((await s.call('list', {}, { as: 'a', headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403)
  assert.equal((await s.call('toString')).status, 404)
  assert.equal((await s.call('delete', { group: group.id }, { as: 'a' })).ok, true)
  assert.equal(night.room.group, undefined)
  night.play(1, 0)
  assert.deepEqual((await s.call('list', {}, { as: 'a' })).groups, [])
})

test('people who left before saving, or asked not to be saved, are not stored', async t => {
  const s = await site(t)
  const night = s.room('Ana', 'Ben', 'Cy')
  night.play(3, 1, 0)
  night.room.players.shift()
  const { group } = await s.call('save', { ...night.host, name: 'Crew' }, { as: 'a' })
  assert.deepEqual(await s.table(night), { Ben: [0, 1, 1], Cy: [0, 1, 1] })
  assert.equal((await s.call('member', { ...night.key(night.seats[2]), choice: 'none' })).unsaved, true)
  night.play(1, 9)
  assert.deepEqual(await s.table(night), { Ben: [0, 2, 1] })
  assert.deepEqual(s.store.members(group.id).map(m => m.name), ['Ben'])
})

test('a storage failure never stops a game, and the result is saved afterwards', async t => {
  t.mock.method(console, 'error', () => {})
  const s = await site(t)
  const night = s.room('Ana', 'Ben')
  await s.call('save', { ...night.host, name: 'Crew' }, { as: 'a' })
  const broken = t.mock.method(s.store, 'record', () => { throw Error('disk full') })
  night.play(1, 0)
  assert.equal(night.room.night.played, 1)
  assert.deepEqual(await s.table(night), {})
  broken.mock.restore()
  night.play(1, 0)
  assert.deepEqual(await s.table(night), { Ana: [2, 2, 1], Ben: [0, 2, 1] })
})

test('without a folder or accounts, groups are off', async t => {
  t.mock.method(console, 'error', () => {})
  assert.equal(openGroups({}), null)
  assert.equal(openGroups({ DATA_DIR: '/dev/null/nope' }), null)
  const server = createServer(groupRoutes({ store: null, account: null, rooms: new Map() })).listen(0)
  t.after(() => server.close())
  await once(server, 'listening')
  const { port } = /** @type {import('node:net').AddressInfo} */ (server.address())
  assert.equal((await fetch(`http://127.0.0.1:${port}/api/groups/list`, { method: 'POST' })).status, 503)
})

test('nights split after a long gap, and unused groups are deleted with everything in them', t => {
  const store = openStore(join(folder(t), 'a.db'))
  t.after(() => store.close())
  const start = 1_800_000_000_000
  const { id } = store.createGroup('a', 'Crew', start)
  const member = store.addMember(id, { name: 'Ana', avatar: 0 })
  const play = (key, at) => store.record(id, { id: key, game: 'quiz', at, players: [{ member, won: true }] })
  play('1', start)
  play('1', start)
  play('2', start + nightGap - 1)
  play('3', start + nightGap * 2)
  const [{ wins, games, nights }] = store.standings(id)
  assert.deepEqual([wins, games, nights], [3, 3, 2])
  store.touch(id, start)
  assert.equal(store.prune(start + keepUnused), 0)
  assert.equal(store.prune(start + keepUnused + 1), 1)
  assert.deepEqual(store.members(id), [])
})

test('sessions must come from this Clerk instance, for this site, and still be valid', async () => {
  const env = {
    VITE_ACCOUNTS_ENABLED: 'true', VITE_CLERK_ALLOWED_ORIGINS: 'https://play.example.test',
    VITE_CLERK_PUBLISHABLE_KEY: 'pk_live_' + Buffer.from('clerk.play.example.test$').toString('base64url'),
  }
  assert.equal(accountIssuer(env), 'https://clerk.play.example.test')
  assert.equal(accountIssuer({ ...env, VITE_ACCOUNTS_ENABLED: 'false' }), null)
  assert.equal(accountCheck({}), null)
  const { publicKey, privateKey } = await generateKeyPair('RS256')
  const verify = accountCheck(env, createLocalJWKSet({ keys: [{ ...await exportJWK(publicKey), kid: 'k', alg: 'RS256' }] }))
  const sign = (claims = {}, expires = '1m', key = privateKey) => new SignJWT({
    iss: 'https://clerk.play.example.test', sub: 'user_1', azp: 'https://play.example.test', ...claims,
  }).setProtectedHeader({ alg: 'RS256', kid: 'k' }).setExpirationTime(expires).sign(key)
  assert.equal(await verify(await sign()), 'user_1')
  const stranger = await generateKeyPair('RS256')
  for (const token of ['x', await sign({ iss: 'https://clerk.other.test' }), await sign({ azp: 'https://other.test' }),
    await sign({ sts: 'pending' }), await sign({ sub: undefined }), await sign({}, '-1m'), await sign({}, '1m', stranger.privateKey)]) {
    await assert.rejects(verify(token), /Sign in again/)
  }
  const down = accountCheck(env, async () => { throw new TypeError('fetch failed') })
  await assert.rejects(down(await sign()), /fetch failed/)
})

test('a live room reports each finished game once, with its players and winners', async t => {
  const { host, join, rooms, code } = await setup(t, 'quiz')
  const seen = []
  const a = await join('Ari')
  const b = await join('Bo')
  rooms.get(code).recorded = result => seen.push(result)
  await host.send('start')
  while (host.view.phase !== 'final') {
    const next = Math.max(1, host.view.round)
    await Promise.all([host, a, b].map(p => p.wait(r => r.phase === 'play' && r.round >= next)))
    await Promise.all([a.answer(0), b.answer(1)])
    await host.wait(r => r.phase === 'reveal')
    const { round } = host.view
    await host.send('next')
    await host.wait(r => r.phase === 'final' || r.round > round)
  }
  assert.equal(seen.length, 1)
  assert.deepEqual(seen[0].players.map(p => p.name), ['Ari', 'Bo'])
  const high = Math.max(...host.view.players.map(p => p.score))
  assert.deepEqual(seen[0].winners.map(p => p.id), high ? host.view.players.filter(p => p.score === high).map(p => p.id) : [])
})

test('only the host is offered to save, after a finished game, and everyone sees the group', async t => {
  const s = await site(t)
  const night = s.room('Ana', 'Ben')
  const { room, seats: [ana] } = night
  const offered = seat => !!roomState(room, seat).canSaveGroup
  assert.equal(offered(room.host), false)
  night.play(1, 0)
  assert.equal(offered(room.host), false)
  room.savable = true
  assert.equal(offered(room.host), true)
  assert.equal(offered(ana), false)
  await s.call('save', { ...night.host, name: 'Crew' }, { as: 'a' })
  assert.equal(offered(room.host), false)
  assert.deepEqual(roomState(room, ana).group, { name: 'Crew', saved: 'ask' })
  const { member } = await s.call('member', { ...night.key(ana), choice: 'new' })
  assert.deepEqual(roomState(room, ana).group, { name: 'Crew', saved: 'yes' })
  assert.equal((await s.call('standings', night.key(ana))).me, member)
})

test('the owner can review nights, rename, merge duplicates and remove people', async t => {
  const s = await site(t)
  const night = s.room('Ana', 'Ben', 'Benny')
  const { group } = await s.call('save', { ...night.host, name: 'Crew' }, { as: 'a' })
  await s.call('save', { ...s.room('X').host, name: 'Work' }, { as: 'a' })
  night.play(1, 2, 2)
  night.play(5, 0, 1)
  const mine = (action, body) => s.call(action, { group: group.id, ...body }, { as: 'a' })
  const { standings, nights } = await mine('details')
  assert.equal(nights.length, 1)
  assert.deepEqual(nights[0].games, [{ game: 'quiz', winners: ['Ben', 'Benny'] }, { game: 'quiz', winners: ['Ana'] }])
  const id = name => standings.find(m => m.name === name).id
  assert.equal((await mine('rename', { name: 'work' })).ok, false)
  assert.equal((await mine('rename', { name: 'Friday' })).group.name, 'Friday')
  assert.equal(night.room.group.name, 'Friday')
  assert.match((await mine('merge', { from: id('Benny'), into: id('Ben') })).error, /open room/)
  assert.match((await mine('remove', { member: id('Ana') })).error, /open room/)
  night.room.players = []
  assert.equal((await mine('merge', { from: id('Ben'), into: id('Ben') })).ok, false)
  // They shared a game that both won. It counts once.
  const merged = await mine('merge', { from: id('Benny'), into: id('Ben') })
  assert.deepEqual(merged.standings.map(m => [m.name, m.wins, m.games]), [['Ana', 1, 2], ['Ben', 1, 2]])
  assert.deepEqual((await mine('remove', { member: id('Ana') })).standings.map(m => m.name), ['Ben'])
  for (const action of ['details', 'rename', 'merge', 'remove']) {
    assert.equal((await s.call(action, { group: group.id, name: 'Z', from: id('Ben'), into: id('Ana'), member: id('Ben') }, { as: 'b' })).ok, false)
  }
})

test('the host can have a player asked again, and only tonight’s results move', async t => {
  const s = await site(t)
  const one = s.room('Ana', 'Ben')
  const { group } = await s.call('save', { ...one.host, name: 'Crew' }, { as: 'a' })
  one.play(3, 0)
  const two = s.room('Cy', 'Ben')
  await s.call('open', { ...two.host, group: group.id }, { as: 'a' })
  const [cy, ben] = two.seats
  const { members } = await s.call('member', two.key(cy))
  await s.call('member', { ...two.key(cy), choice: members.find(m => m.name === 'Ana').id })
  two.play(4, 0)
  assert.deepEqual((await s.table(two)).Ana, [2, 2, 1])
  assert.equal((await s.call('askAgain', { ...two.key(ben), player: cy.id })).ok, false)
  assert.equal((await s.call('askAgain', { ...two.host, player: cy.id })).ok, true)
  assert.equal(roomState(two.room, cy).group.saved, 'ask')
  await s.call('member', { ...two.key(cy), choice: 'new' })
  const table = await s.table(two)
  assert.deepEqual([table.Ana, table.Cy], [[1, 1, 1], [1, 1, 1]])
})
