import { check, InvalidAction } from './validation.mjs'

export function buzzerDeal() {
  return { number: 1, state: 'ready', entries: [], revision: 0 }
}

const referee = (room, player) => player === room.host || player.id === room.remote

export function buzzerView(room, player) {
  const { number, state, entries, revision, undo } = room.card
  const view = { number, state, entries, revision }
  if (undo && room.phase === 'play' && referee(room, player)) view.undo = undo.label
  return view
}

export function removeBuzz(room, id) {
  const board = room.card
  board.entries = board.entries.filter(entry => entry.id !== id)
  if (board.undo?.id === id) delete board.undo
}

function seated(room, id) {
  const player = room.players.find(p => p.id === id && p.token !== null)
  check(player, 'That player has left the game.')
  return player
}

// Only reverse the referee's decision. In particular, a pass may have
// been followed by more buzzes, all of which must retain their places.
function undoDecision(room) {
  const board = room.card
  const undo = board.undo
  check(undo, 'There’s no decision to undo.')
  if (undo.score !== undefined) seated(room, undo.id).score = undo.score
  if (undo.op === 'pass' || undo.op === 'correct') {
    board.entries = board.entries.map(entry => entry.id === undo.id ? { id: entry.id } : entry)
  }
  if (undo.op === 'close' || undo.op === 'correct') board.state = 'open'
  delete board.undo
}

function judge(room, { op, id, delta }) {
  const board = room.card
  switch (op) {
    case 'open':
      check(board.state === 'ready', 'The buzzers have already opened for this question.')
      board.state = 'open'
      return
    case 'pass':
    case 'correct': {
      check(board.state === 'open', 'The buzzers aren’t open.')
      const first = board.entries.find(entry => !entry.result)
      check(first && first.id === id, 'Check who’s up before judging the answer.')
      const player = seated(room, id)
      if (op === 'correct') {
        board.undo = { op, id, score: player.score, label: 'Point for ' + player.name }
        player.score++
        board.state = 'closed'
      } else {
        board.undo = { op, id, label: 'Passed ' + player.name }
      }
      board.entries = board.entries.map(entry => entry === first ? { id, result: op } : entry)
      return
    }
    case 'close':
      check(board.state === 'open', 'The buzzers aren’t open.')
      board.state = 'closed'
      board.undo = { op, label: 'Closed question' }
      return
    case 'next':
      check(board.state === 'closed', 'Close this question first.')
      board.number++
      board.state = 'ready'
      board.entries = []
      delete board.undo
      return
    case 'adjust': {
      const player = seated(room, id)
      check(delta === 1 || delta === -1, 'Add or subtract one point.')
      check(player.score + delta >= 0, 'That score is already zero.')
      const label = (delta === 1 ? 'Point for ' : 'Point off ') + player.name
      board.undo = { op, id, score: player.score, label }
      player.score += delta
      return
    }
    case 'undo':
      return undoDecision(room)
    default:
      throw new InvalidAction('Choose a referee action.')
  }
}

export function buzzerMove(room, player, action) {
  check(room.game === 'buzzer' && room.phase === 'play', 'There’s no live buzzer game.')
  const board = room.card
  check(action.number === board.number, 'The question has changed.')
  if (player !== room.host) {
    check(room.players.includes(player) && player.token !== null && (player.socket || player.connected),
      'Reconnect to the game first.')
  }
  // Audience entries append in room acceptance order. They never
  // invalidate another player's buzz or a pending referee decision.
  if (action.op === 'buzz') {
    check(player !== room.host, 'Join as a player to buzz.')
    if (board.entries.some(entry => entry.id === player.id)) return
    check(board.state === 'open', 'The buzzers aren’t open.')
    board.entries = [...board.entries, { id: player.id }]
    return
  }
  check(referee(room, player), 'Only the host or remote can judge this game.')
  check(action.revision === board.revision, 'The referee has already made a change.')
  judge(room, action)
  board.revision++
}
