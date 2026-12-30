import assert from 'node:assert/strict'
import { test } from 'node:test'
import { games } from '../shared/games.mjs'
import { secondsFor } from '../shared/timing.mjs'
import { registry } from '../server/registry.mjs'
import { createRoom, joinPlayer, leavePlayer, playAction, roomState } from '../server/rooms.mjs'

const turnGames = ['flip', 'mime', 'describe', 'tales', 'jobs', 'edit']

function start(game, size) {
  const room = createRoom(game)
  Object.assign(room.host, { connected: true, seenAt: Date.now() })
  for (let i = 0; i < size; i++) {
    Object.assign(joinPlayer(room, { type: 'join', name: 'P' + i, avatar: i }), { connected: true, seenAt: Date.now() })
  }
  playAction(room, room.host, { type: 'start', position: roomState(room, room.host).position })
  return room
}

test('a running turn keeps its length when somebody leaves', () => {
  const room = start('mime', 9)
  const length = () => roomState(room, room.host).clock
  assert.equal(length(), secondsFor('mime', 1, undefined, 0, 9))
  leavePlayer(room, room.players.find(p => p.id !== room.order[0]))
  assert.equal(length(), secondsFor('mime', 1, undefined, 0, 9))
  assert.equal(length() * 1000, Math.round((room.endAt - Date.now()) / 1000) * 1000)
})

test('small groups get full turns, and big groups share the same total time', () => {
  for (const game of turnGames) {
    const turn = turns => secondsFor(game, 1, undefined, 0, turns)
    assert.ok(registry[game].rotates, game)
    assert.equal(turn(4), games[game].seconds, game + ' is unchanged for four')
    assert.ok(turn(12) >= 25, game + ' still leaves time to play')
    for (let n = 5; n <= 12; n++) assert.ok(turn(n) <= turn(n - 1), `${game} never gets longer with ${n}`)
    assert.ok(turn(12) * 12 <= 7.5 * 60, game + ' keeps twelve turns under eight minutes')
    assert.equal(secondsFor(game, 2, undefined, 0, 12), turn(12) * 2, 'The host can still slow it down')
  }
  assert.equal(secondsFor('draw', 1, undefined, 0, 12), games.draw.seconds)
})

test('the room deals out the same turn length it tells the phones', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_800_000_000_000 })
  for (const [size, seconds] of [[4, 60], [12, 35]]) {
    const room = start('mime', size)
    const view = roomState(room, room.host)
    assert.equal(view.total, size)
    assert.equal(room.endAt - Date.now(), seconds * 1000)
    assert.equal(secondsFor(view.game, view.pace, view.stage, 0, view.total), seconds)
  }
})

test('voting leaves time to read every entry', () => {
  for (const game of ['punchline', 'museum', 'photo']) {
    const vote = entries => secondsFor(game, 1, 'vote', entries)
    assert.ok(vote(12) >= 50, `${game} gives twelve entries at least 50 seconds`)
    assert.ok(vote(3) <= 40, `${game} stays quick for a small group`)
    assert.equal(secondsFor(game, 2, 'vote', 12), vote(12) * 2)
  }
})
