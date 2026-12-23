import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { test } from 'node:test'
import { games } from '../shared/games.mjs'
import { venue } from '../server/clients.mjs'
import { roomState } from '../server/rooms.mjs'
import { attachRooms } from '../server/sockets.mjs'
import { eligible } from '../server/stages.mjs'
import { bots, referee } from './bots.mjs'

// Phones lock, leave, join late and take over as host at random moments, in
// every game. Nothing may break, and no clock may run out without moving on.
// A failure names its seed, so the same evening can be played again.
function dice(seed) {
  const roll = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32
  }
  return { roll, chance: odds => roll() < odds, pick: list => list[Math.floor(roll() * list.length)] }
}

// Stands in for the network, so an evening takes milliseconds.
function connect(io) {
  const socket = new EventEmitter()
  const receive = socket.emit.bind(socket)
  Object.assign(socket, {
    data: {}, connected: true, handshake: { address: '10.0.0.1', headers: {} },
    conn: Object.assign(new EventEmitter(), { writeBuffer: [], close() {} }),
    volatile: { emit() {} },
    emit(event, data) {
      if (event === 'state') socket.position = data.position
      return true
    },
    act(type, data) {
      let reply
      receive('action', { type, ...data }, value => { reply = value })
      return reply
    },
    disconnect() {
      if (!socket.connected) return
      socket.connected = false
      receive('disconnect')
    },
  })
  io.emit('connection', socket)
  return socket
}

function evening(t, { io, rooms }, game, seed) {
  const { roll, chance, pick } = dice(seed)
  const device = (type, data) => {
    const socket = connect(io)
    const reply = socket.act(type, data)
    return { socket, ...reply }
  }
  const host = device('create', { game })
  const { code } = host
  const room = rooms.get(code)
  let devices = [host]
  const join = () => {
    const phone = device('join', { code, name: 'Player ' + devices.length, avatar: devices.length % 12 })
    if (phone.ok) devices.push(phone)
  }
  for (let i = 0; i < Math.max(games[game].min, 3); i++) join()

  const hosting = () => devices.find(d => d.socket.connected && d.socket.data.session?.seat === room.host)
  const holding = player => devices.find(({ socket: { connected, data } }) => connected &&
    (data.session?.seat === player || (data.session?.seat === room.host && room.host.playerId === player.id)))

  function disturb() {
    const one = pick(devices)
    const { socket } = one
    const event = roll()
    if (event < 0.1) socket.disconnect()
    else if (event < 0.25) {
      const lost = devices.find(d => !d.socket.connected)
      if (!lost) return
      lost.socket = connect(io)
      if (!lost.socket.act('resume', { code, token: lost.token }).ok) devices = devices.filter(d => d !== lost)
    } else if (event < 0.265 && one !== host) {
      socket.act('leave')
      devices = devices.filter(d => d !== one)
    } else if (event < 0.28 && devices.length < 12) join()
    else if (event < 0.29) hosting()?.socket.act('kick', { id: pick(room.players)?.id })
    else if (event < 0.31) socket.act('takeHost')
    else if (event < 0.32) socket.act('passHost', { id: pick(room.players)?.id })
    else if (event < 0.35) {
      hosting()?.socket.act(pick(['pause', 'unpause', 'extend', 'hold', 'lobby', 'autoNext', 'reveal', 'wrapUp']), { on: chance(0.7) })
    }
  }

  function play() {
    const lead = hosting()?.socket
    const { position } = lead ?? {}
    if (room.phase === 'lobby') {
      if (!lead?.act('start', { intro: chance(0.7) }).ok && devices.length < 12) join()
    } else if (room.phase === 'intro') {
      for (const { socket } of devices) if (chance(0.6)) socket.act('gotIt')
    } else if (room.phase === 'reveal') {
      if (chance(0.5)) lead?.act('next', { position })
    } else if (room.phase === 'play' && room.pausedAt == null) {
      for (const [index, player] of [...room.players].entries()) {
        const phone = holding(player)?.socket
        if (!phone || chance(0.35) || room.phase !== 'play' || player.answer !== undefined || !eligible(room, player)) continue
        let moves
        // A bot may look for somebody who has just left.
        try { moves = bots[room.game](room, player, index) } catch { continue }
        for (const move of moves) phone.act(move.type, { round: room.round, stage: room.card?.stage, position: phone.position, ...move })
      }
      for (const move of referee[room.game]?.(room) ?? []) {
        lead?.act('buzz', { number: room.card.number, revision: room.card.revision, position: lead.position, ...move })
      }
      if (!room.endAt && chance(0.15)) lead?.act('reveal', { position: lead.position })
    }
  }

  for (let step = 0; step < 150 && rooms.has(code) && room.phase !== 'final' && devices.length; step++) {
    disturb()
    if (rooms.has(code)) play()
    t.mock.timers.tick(Math.floor(roll() * roll() * 30_000))
    if (!rooms.has(code)) break
    const late = room.phase === 'play' && room.pausedAt == null && room.endAt > 0 && Date.now() - room.endAt
    assert.ok(!(late > 1000), `${game}, seed ${seed}: the clock ran out and nothing happened`)
    for (const seat of [room.host, ...room.players]) roomState(room, seat)
  }
  const finished = room.phase === 'final'
  for (const { socket } of devices) socket.disconnect()
  // Every deserted room closes in the end.
  t.mock.timers.tick(4 * 60 * 60_000)
  assert.ok(!rooms.has(code), `${game}, seed ${seed}: the room never closed`)
  return finished
}

test('a game survives phones that drop out, leave and come back at any moment', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout', 'setInterval'], now: 1_800_000_000_000 })
  const reports = t.mock.method(console, 'error', () => {})
  const io = new EventEmitter()
  const { rooms } = attachRooms(io, Object.fromEntries(Object.keys(venue).map(limit => [limit, Infinity])))
  let finished = 0
  for (const [index, game] of Object.keys(games).entries()) {
    for (let night = 0; night < 3; night++) {
      const seed = index * 100 + night
      finished += evening(t, { io, rooms }, game, seed)
      assert.deepEqual(reports.mock.calls.map(call => call.arguments[0]), [], `${game}, seed ${seed}`)
    }
  }
  assert.ok(finished > 60, 'Most of these evenings should reach a final score, not ' + finished)
})
