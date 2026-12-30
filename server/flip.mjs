import { check, cleanText } from './validation.mjs'
import { takeGuestPrompt } from './guestCards.mjs'
import { takeCustom } from './custom.mjs'
import { deal } from './deal.mjs'
import { tournamentCrews } from './tournament.mjs'
import { relayPlan } from '../shared/teams.mjs'

// These seats belong to one handset. They have no credentials or heartbeat
// of their own and never enter the QR roster when the lobby reopens.
export function sharedPlayers(room, seat, input) {
  check(room.game === 'flip' && seat === room.host && room.phase === 'lobby' && !room.players.length,
    'Use one phone before anyone joins the room.')
  check(Array.isArray(input) && input.length >= 2 && input.length <= 12, 'Choose 2 to 12 players.')
  const names = Array.from(input, name => cleanText(name, 16))
  check(names.every(Boolean), 'Use up to 16 characters for each name.')
  check(new Set(names.map(name => name.toLowerCase())).size === names.length, 'Give each player a different name.')
  return names.map((name, avatar) => ({ id: 'local-' + avatar, name, avatar, connected: true, score: 0, gain: 0 }))
}

export function startFlipRelay(room, lap) {
  if (!room.settings?.flip?.teamRelay || lap.length < 4) return
  const plan = room.teams && !room.tournament?.active && !room.sharedPhone ? relayPlan(room.players) : undefined
  const teams = plan
    ? plan.sides.map(side => lap.filter(id => side.some(p => p.id === id)))
    : tournamentCrews(room) ?? [0, 1].map(side => lap.filter((_, i) => i % 2 === side))
  room.flipTeams = teams
  // Both teams get equal time. Keep cycling through the smaller side
  // across laps so the same player doesn't always get the extra turn.
  const turns = Math.max(teams[0].length, teams[1].length) * room.turns
  return Array.from({ length: turns }, (_, i) => teams.map(ids => ids[i % ids.length])).flat()
}

export function nextFlipCard(room, actorId) {
  return takeGuestPrompt(room, actorId) ?? takeCustom(room) ?? deal(room)
}

export function activeFlipId(room) {
  return room.performance?.stealer ?? room.performance?.performer
}

export function flipPlayer(room, seat, actorId = activeFlipId(room)) {
  const player = room.players.find(p => p.id === actorId)
  // The paired TV also has id 'host'. Compare seat objects for private cards.
  if (player && (room.sharedPhone ? seat === room.host : seat === player)) return player
}

// The outgoing team has already seen the unfinished card. Give the
// opposing team a fresh card, dealt only after they raise their phone.
export function offerFlipSteal(room) {
  if (!room.flipTeams) return false
  const turn = room.performance
  if (turn.stealer) {
    if (room.card.word && !turn.stealResult) turn.stealResult = { word: room.card.word, solved: false }
    return false
  }
  if (!room.card.word || turn.finished) return false
  const pack = room.customPacks?.flip
  if (pack?.mode === 'only' && turn.marks.length + 1 >= pack.cards.length) return false
  const opponents = room.flipTeams.find(ids => !ids.includes(turn.performer))
  const available = id => room.players.some(p => p.id === id && p.token !== null && (p.socket || p.connected))
  if (!available(turn.performer) || opponents.filter(available).length < 2) return false
  const upcoming = room.order.slice(room.round).concat(room.order.slice(0, room.round))
  turn.stealer = upcoming.find(id => opponents.includes(id) && available(id))
  if (!turn.stealer) return false
  turn.lastWord = room.card.word
  room.card = { stage: 'ready' }
  room.endAt = 0
  room.extensions = 0
  return true
}

function teammates(room, id) {
  const team = room.flipTeams?.find(ids => ids.includes(id)) ?? [id]
  return room.players.filter(p => team.includes(p.id))
}

export function scoreFlipRelay(room) {
  if (!room.flipTeams) return
  const { performer, solved, stealer, stealResult } = room.performance
  for (const p of teammates(room, performer)) p.gain = solved
  if (stealer) for (const p of teammates(room, stealer)) p.gain = stealResult?.solved ? 1 : 0
}

export const clueBonus = 2

// The guesser thanks one friend after each turn. Choosing someone else
// moves the bonus, and choosing the same friend again takes it back.
export function thankClueGiver(room, seat, { id }) {
  check(!room.flipTeams, 'Relay teams share each hit instead of a clue bonus.')
  const player = flipPlayer(room, seat)
  check(player, 'Only the guesser can choose the best clue giver.')
  const friend = room.players.find(p => p.id === id)
  check(friend && friend !== player && friend.token !== null && room.players.length > 2, 'Choose a friend who gave clues.')
  const turn = room.performance
  const previous = room.players.find(p => p.id === turn.best)
  if (previous) {
    previous.gain -= clueBonus
    previous.score -= clueBonus
  }
  turn.best = previous === friend ? undefined : friend.id
  if (!turn.best) return
  friend.gain += clueBonus
  friend.score += clueBonus
}

export function correctFlip(room, seat, { index, solved, steal }) {
  const turn = room.performance
  const player = flipPlayer(room, seat, steal ? turn.stealer : turn.performer)
  check(player, 'Only the guesser can correct the score.')
  check(typeof solved === 'boolean' && Number.isInteger(index) && index >= 0 &&
    (steal ? steal === true && turn.stealResult && index === 0 : index < turn.marks.length), 'Choose a card.')
  const mark = steal ? turn.stealResult : turn.marks[index]
  if (mark.solved === solved) return
  mark.solved = solved
  const change = solved ? 1 : -1
  if (!steal) {
    turn.solved += change
    if (!room.flipTeams && player.matchStats) player.matchStats.flip = (player.matchStats.flip ?? 0) + change
  }
  for (const p of teammates(room, player.id)) {
    p.gain += change
    p.score += change
  }
}
