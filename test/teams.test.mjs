import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRoom, joinPlayer, playAction, roomState, stopClock } from '../server/rooms.mjs'
import { games } from '../shared/games.mjs'
import { leadingTeams, takesTeams, teamScores } from '../shared/teams.mjs'

function lobby(t, size, game = 'dilemma') {
  const room = createRoom(game)
  t.after(() => stopClock(room))
  const join = i => Object.assign(joinPlayer(room, { type: 'join', name: 'P' + i, avatar: i }), { connected: true })
  const players = Array.from({ length: size }, (_, i) => join(i))
  const teams = (seat, op, id) => playAction(room, seat, { type: 'teams', op, id })
  return { room, players, join, teams, view: seat => roomState(room, seat ?? room.host) }
}
const sizes = view => [0, 1].map(team => view.players.filter(p => p.team === team).length)

test('teams are even, take in newcomers and only change in the lobby', t => {
  const { room, players, join, teams, view } = lobby(t, 5)
  assert.equal(view().teams, false)
  assert.throws(() => teams(players[0], 'on'), /Only the host/)
  teams(room.host, 'on')
  assert.deepEqual(sizes(view()).sort(), [2, 3])
  join(5)
  assert.deepEqual(sizes(view()), [3, 3])
  const before = players[0].team
  teams(players[0], 'switch')
  assert.equal(players[0].team, 1 - before)
  assert.throws(() => teams(players[0], 'switch', players[1].id), /Only the host/)
  teams(room.host, 'switch', players[0].id)
  playAction(room, room.host, { type: 'game', game: 'cross' })
  assert.equal(view().teams, undefined, 'Word Crossing makes its own teams')
  teams(room.host, 'off')
  assert.throws(() => teams(room.host, 'on'), /its own way/)
  playAction(room, room.host, { type: 'game', game: 'dilemma' })
  assert.equal(view().teams, false, 'a refused change leaves teams off')
  teams(room.host, 'on')
  playAction(room, room.host, { type: 'start' })
  assert.equal(view().teams, true)
  assert.throws(() => teams(room.host, 'shuffle'), /lobby/)
})

test('the better average wins the night for the whole team', t => {
  const { room, players, teams, view } = lobby(t, 5)
  teams(room.host, 'on')
  players.forEach((p, i) => { p.team = i < 2 ? 0 : 1 })
  playAction(room, room.host, { type: 'start' })
  const scores = [900, 100, 1000, 200, 0]
  while (room.phase !== 'final') {
    players.forEach((p, i) => { p.score = scores[i] })
    playAction(room, room.host, { type: room.phase === 'play' ? 'reveal' : 'next', round: room.round, position: view().position })
  }
  assert.deepEqual(teamScores(view().players).map(side => side.average), [500, 400])
  assert.deepEqual(view().night.games[0].winners, [players[0].id, players[1].id])
})

test('one empty side means everyone plays for themselves', t => {
  const { room, players, teams, view } = lobby(t, 4)
  teams(room.host, 'on')
  for (const p of players) p.team = 0
  playAction(room, room.host, { type: 'start' })
  assert.equal(view().teams, undefined)
  assert.ok(view().players.every(p => p.team === undefined))
})

test('ties, empty scores and games without their own scores', () => {
  assert.deepEqual(leadingTeams([{ team: 0, score: 5 }, { team: 1, score: 5 }]), [0, 1])
  assert.deepEqual(leadingTeams([{ team: 0, score: 0 }, { team: 1, score: 0 }]), [])
  assert.deepEqual(Object.keys(games).filter(id => ['relay', 'cross', 'bill', 'signal', 'vault', 'quiz'].includes(id) && takesTeams(id)), ['quiz'])
})

test('switching teams off and on again keeps the sides people chose', t => {
  const { room, players, teams } = lobby(t, 6)
  teams(room.host, 'on')
  teams(players[0], 'switch')
  const sides = players.map(p => p.team)
  teams(room.host, 'off')
  assert.equal(roomState(room, room.host).players[0].team, undefined)
  teams(room.host, 'on')
  assert.deepEqual(players.map(p => p.team), sides)
})
