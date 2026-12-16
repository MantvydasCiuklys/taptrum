import { randomInt, take } from './deal.mjs'
import { check } from './validation.mjs'

// The statements are spoken aloud. Only the position of the lie matters.
export function talesDeal(room) {
  return {
    stage: 'tell',
    speaker: room.order[room.round - 1],
    ideas: take(room, 3).map(card => card.prompt),
    lie: randomInt(3),
  }
}

export function talesView({ card }, seat, reveal) {
  const { speaker, stage, ideas, lie } = card
  if (reveal && stage === 'tell') return { speaker, passed: true }
  const tale = { speaker }
  if (seat.id === speaker || reveal) tale.lie = lie
  if (seat.id === speaker && stage === 'tell') tale.ideas = ideas
  return tale
}

function checkStatement(value) {
  check(Number.isInteger(value) && value >= 0 && value < 3, 'Choose statement 1, 2 or 3.')
}

export function taleLie(room, player, { round, value }) {
  check(room.game === 'tales' && room.phase === 'play' && round === room.round &&
    room.card.stage === 'tell' && room.endAt > Date.now(), 'The story has ended.')
  check(player.id === room.card.speaker, 'Only the storyteller can move the lie.')
  checkStatement(value)
  room.card.lie = value
}

export function talesSubmit({ card }, player, value) {
  if (card.stage === 'tell') {
    check(player.id === card.speaker, 'Wait for the storyteller to open voting.')
    check(value === 1 || value === -1, 'Open voting or pass your turn.')
    return
  }
  check(player.id !== card.speaker, 'Leave the vote to the listeners.')
  checkStatement(value)
}

export function openTaleVote({ card, players }) {
  delete card.ideas
  // No answer means the host opened voting or the clock ran out.
  if (players.some(player => player.answer === -1)) return false
  card.stage = 'vote'
  return true
}

export function talesScore({ card, players }) {
  // Passing or leaving before the ballot never identifies the lie.
  if (card.stage === 'tell') {
    delete card.ideas
    delete card.lie
    return
  }
  const speaker = players.find(player => player.id === card.speaker)
  for (const voter of players) {
    if (voter === speaker || voter.answer === undefined) continue
    if (voter.answer === card.lie) voter.gain = 500
    else speaker.gain += 500
  }
}
