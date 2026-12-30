import assert from 'node:assert/strict'
import { test } from 'node:test'
import { games } from '../shared/games.mjs'
import { registry } from '../server/registry.mjs'
import { eligible } from '../server/stages.mjs'
import {
  advanceClock, createRoom, holdRoom, ink, InvalidAction, joinPlayer, playAction, reopenRoom, roomState, stopClock,
} from '../server/rooms.mjs'
import { bots, referee } from './bots.mjs'

const ids = Object.keys(games)
const liveMedia = new Set(['photo', 'soundbooth'])

function lobby(game, size) {
  const room = createRoom(game)
  Object.assign(room.host, { connected: true, seenAt: Date.now() })
  // Photos and sounds never leave memory, so they insist on a live room.
  if (liveMedia.has(game)) room.host.socket = null
  for (let i = 0; i < size; i++) {
    const player = joinPlayer(room, { type: 'join', name: 'Player ' + i, avatar: i })
    Object.assign(player, { connected: true, seenAt: Date.now() })
  }
  return room
}

const send = (room, seat, action) => playAction(room, seat, {
  round: room.round, stage: room.card?.stage, position: roomState(room, seat).position, ...action,
})

const reveals = ['answers', 'authors', 'years', 'fact', 'imposter', 'matches', 'performance']
function checkViews(room) {
  for (const seat of [room.host, ...room.players]) {
    const view = JSON.parse(JSON.stringify(roomState(room, seat)))
    if (room.phase !== 'play') continue
    for (const field of reveals) assert.ok(!(field in view), `${room.game} shows ${field} before the reveal`)
    assert.ok(view.players.every(p => p.gain === 0), room.game + ' shows points before the reveal')
  }
}

// Talking, getting ready and counting down need no taps.
const quiet = new Set(['imposter clues', 'flip countdown', 'shelf study'])

// Let every bot act, then the clock or the host moves the game on.
function takeTurn(t, room, stages) {
  const stage = [room.round, room.card?.stage, room.phase].join()
  const same = () => room.phase === 'play' && stage === [room.round, room.card?.stage, room.phase].join()
  const label = [room.game, room.card?.stage].filter(Boolean).join(' ')
  let moves = 0
  // A writer gets just twelve seconds per word, including the first one.
  t.mock.timers.tick(room.card?.stage === 'compose' ? 4_000 : 15_000)
  if (room.endAt && Date.now() >= room.endAt) advanceClock(room, Date.now())
  for (const [seat, player] of room.players.entries()) {
    if (!same()) break
    if (player.answer !== undefined || !eligible(room, player)) continue
    for (const move of bots[room.game](room, player, seat)) {
      if (!same()) break
      send(room, player, move)
      moves++
    }
  }
  for (const move of same() ? referee[room.game]?.(room) ?? [] : []) {
    send(room, room.host, { type: 'buzz', number: room.card.number, revision: room.card.revision, ...move })
  }
  checkViews(room)
  stages.set(label, (stages.get(label) ?? 0) + moves)
}

// Returns how many moves the players made in each stage.
function finish(t, room) {
  const stages = new Map()
  for (let turn = 0; turn < 400 && room.phase !== 'final'; turn++) {
    if (room.phase === 'play') takeTurn(t, room, stages)
    if (room.phase === 'reveal') {
      checkViews(room)
      send(room, room.host, { type: 'next' })
    } else if (room.phase === 'play' && !room.endAt && turn > 60) send(room, room.host, { type: 'reveal' })
  }
  return stages
}

test('every game in the catalog has rules and a test player', () => {
  assert.deepEqual(Object.keys(registry).sort(), [...ids].sort())
  assert.deepEqual(Object.keys(bots).sort(), [...ids].sort())
})

for (const game of ids) {
  test(`${games[game].title} plays from the lobby to the final screen`, t => {
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_800_000_000_000 })
    for (const size of new Set([games[game].min, Math.max(5, games[game].min), 12])) {
      const room = lobby(game, size)
      send(room, room.host, { type: 'start' })
      assert.equal(room.phase, 'play')
      const stages = finish(t, room)
      assert.equal(room.phase, 'final', `${size} players got stuck in round ${room.round}`)
      const idle = [...stages].filter(([stage, moves]) => !moves && !quiet.has(stage)).map(([stage]) => stage)
      assert.deepEqual(idle, [], 'No player could make a move')
      checkViews(room)
      const { awards = [], lines = [] } = roomState(room, room.host).night
      assert.ok(awards.every(award => award.ids.length && Number.isInteger(award.count)), 'Awards count whole feats')
      assert.ok(lines.every(line => line.text && line.votes > 1))
      send(room, room.host, { type: 'lobby' })
      assert.equal(room.players.length, size)
    }
  })
}

// Save the room the way a deployment does, and continue with the copy.
function restart(t, room) {
  holdRoom(room)
  const savedAt = Date.now()
  const { host: { socket: _socket, ...host }, timer: _timer, players, ...state } = room
  const copy = JSON.parse(JSON.stringify({
    ...state, host, players: players.map(({ grace: _grace, answerGrace: _answerGrace, ...seat }) => seat),
  }))
  stopClock(room)
  t.mock.timers.tick(4000)
  reopenRoom(copy, savedAt)
  for (const seat of [copy.host, ...copy.players]) {
    clearTimeout(seat.grace)
    Object.assign(seat, { connected: true })
    delete seat.seenAt
  }
  return copy
}

test('every game carries on after a restart in the middle of any round', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_800_000_000_000 })
  for (const game of ids) {
    let room = lobby(game, Math.max(5, games[game].min))
    send(room, room.host, { type: 'start' })
    if (liveMedia.has(game)) {
      takeTurn(t, room, new Map())
      assert.equal(room.card.stage, 'vote')
      // Lost ballots are never reconstructed from a player's private media.
      assert.equal(restart(t, room).phase, 'lobby')
      continue
    }
    for (let turn = 0; turn < 400 && room.phase !== 'final'; turn++) {
      const before = room.players.map(p => p.score)
      room = restart(t, room)
      assert.deepEqual(room.players.map(p => p.score), before)
      if (room.pausedAt != null) send(room, room.host, { type: 'unpause' })
      if (room.phase === 'play') takeTurn(t, room, new Map())
      if (room.phase === 'reveal') send(room, room.host, { type: 'next' })
      else if (room.phase === 'play' && !room.endAt && turn > 60) send(room, room.host, { type: 'reveal' })
    }
    assert.equal(room.phase, 'final', game + ' got stuck')
  }
})

// These games have no points. They keep a shared result, or just a story to look back on.
const shared = {
  relay: () => true,
  plot: () => true,
  spotted: room => room.players.every(p => p.spotted.marked.length === 9),
  setlist: room => room.setlist.total > 0,
  lens: room => room.card.lens.tiles.every(tile => tile.stars === 3),
  rank: room => room.recap,
}

test('good play earns points or a shared result in every game', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_800_000_000_000 })
  const missing = ids.filter(game => {
    const room = lobby(game, 6)
    send(room, room.host, { type: 'start' })
    finish(t, room)
    return !(shared[game]?.(room) ?? (room.players.some(p => p.score > 0) || room.team?.hits > 0))
  })
  assert.deepEqual(missing, [])
})

const junk = [undefined, null, -1, 0, 1, 2, 3, 1e9, 1.5, NaN, '', 'x', '0123', 'a'.repeat(5000), true, [], {}, [null],
  [0, 1], [1, 1, 1], [{}], [[]], { x: 1 }, '__proto__', 'constructor']
const types = ['answer', 'aim', 'tagBag', 'wave', 'postcard', 'buzz', 'story', 'song', 'spot', 'title', 'matchPosters',
  'uncover', 'swap', 'table', 'profile', 'perform', 'foul', 'flipReady', 'flipFix', 'flipHold', 'flipBest', 'begin', 'gotIt', 'autoNext', 'hold', 'wrapUp', 'selectPrint', 'posterOK',
  'cameo', 'taleLie', 'relay', 'showChain', 'cross', 'freshQuiz', 'freshDraw', 'nominate', 'skipTonight', 'rest', 'addCard', 'dropCards', 'teams',
  'configure', 'playlist', 'queue', 'remote', 'kick', 'music', 'letBack', 'passHost', 'takeHost', 'game', 'start', 'playHere', 'unknown', '__proto__']
const fields = ['value', 'slot', 'angle', 'previous', 'take', 'kind', 'place', 'item', 'number', 'op', 'revision', 'delta',
  'index', 'prompt', 'text', 'picks', 'pick', 'misses', 'slots', 'pieces', 'to', 'id', 'name', 'avatar', 'turnIndex',
  'solved', 'allow', 'on', 'strokes', 'step', 'seen', 'recent', 'effect', 'replacement', 'prediction', 'bank', 'games', 'game',
  'titles', 'wordGrid', 'custom', 'topics', 'rounds', 'pace', 'columns', 'difficulty', 'closeWords', 'resting', 'sharedNames']

// A small repeatable generator, so a failure can be run again.
function random(seed) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

test('malformed moves are refused in every game and never break a room', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_800_000_000_000 })
  const next = random(20261222)
  const pick = list => list[Math.floor(next() * list.length)]
  const attempt = (room, run, label) => {
    try {
      run()
    } catch (error) {
      if (!(error instanceof InvalidAction)) throw new Error(`${room.game}: ${label}`, { cause: error })
    }
  }
  for (const game of ids) {
    const room = lobby(game, Math.max(4, games[game].min))
    attempt(room, () => send(room, room.host, { type: 'start' }), 'start')
    for (let i = 0; i < 320; i++) {
      const seat = pick([room.host, ...room.players])
      const action = { type: i % 3 ? pick(types) : pick(['answer', ...types.slice(0, 26)]) }
      for (const field of fields) if (next() < .5) action[field] = pick(junk)
      attempt(room, () => send(room, seat, action), JSON.stringify(action).slice(0, 200))
      attempt(room, () => ink({ room, seat }, pick([...junk, { op: 'add' }, { op: 'start', stroke: pick(junk) }])), 'ink')
      if (i % 40 === 39 && room.endAt) {
        t.mock.timers.tick(Math.max(0, room.endAt - Date.now()) + 1)
        advanceClock(room, Date.now())
      }
      checkViews(room)
    }
  }
})
