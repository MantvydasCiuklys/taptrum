import { games } from '../shared/games.mjs'
import { check } from './validation.mjs'
import { activeGuide } from './picture.mjs'

const connected = p => !!p.socket || p.connected === true
export const canStart = room => room.players.filter(p => !p.resting && connected(p)).length >= games[room.game].min
export const checking = room => room.flow?.kind === 'ready'
export const newFlow = kind => ({kind, key:crypto.randomUUID()})

// Use the same handoff for previews and actual turns, even if a player
// drops out while results are on screen. On a relay, let a teammate take
// their place first so the teams can keep alternating.
export function nextTurnIndex({ order, round, players, flipTeams }) {
  const due = order[round]
  const available = id => players.some(p => p.id === id && p.token !== null && connected(p))
  if (!due || available(due)) return round
  const team = flipTeams?.find(ids => ids.includes(due))
  let fallback
  for (let i = round + 1; i < order.length; i++) {
    if (!available(order[i])) continue
    if (!team || team.includes(order[i])) return i
    fallback ??= i
  }
  return fallback ?? round
}

export function startCheck(room, player, action, queued = false) {
  check(!room.unpicked && room.phase === 'lobby' && !room.flow,
    'Choose a game in the lobby first.')
  check(canStart(room), 'Wait for enough players to join.')
  const flow = newFlow('ready')
  flow.restartPack = action.restartPack === true
  flow.accepted = room.players.includes(player) ? [player.id] : []
  if (queued) flow.force = 'queued'
  room.flow = flow
}

export function acknowledge(room, player, value) {
  check(checking(room) && !room.flow.force && room.players.includes(player) && !player.resting,
    'Wait for a ready check.')
  check(typeof value === 'boolean', 'Choose whether you’re ready.')
  const accepted = new Set(room.flow.accepted)
  if (value) accepted.add(player.id)
  else accepted.delete(player.id)
  room.flow.accepted = [...accepted]
}

// A returning phone, a new arrival or a player stepping out can change a
// countdown. A forced start still needs the actual game minimum.
export function readyDelay(room) {
  if (!canStart(room)) return 0
  if (room.flow.force) return room.flow.force === 'queued' ? 6000 : 3000
  return room.players.every(p => p.resting || connected(p) && room.flow.accepted.includes(p.id)) ? 3000 : 0
}

export function pacingView(room) {
  const view = {}
  if (room.autoSeconds) view.autoSeconds = room.autoSeconds
  if (room.flow) {
    const { kind, accepted, force, held } = room.flow
    view.flow = { kind, ...(accepted ? {accepted} : {}), ...(force ? {force} : {}), ...(held ? {held:true} : {}) }
  }
  if (room.missingPlayer) view.missingPlayer = room.missingPlayer
  return view
}

// Only pause for publicly known roles whose device is essential right now.
// Never expose a hidden role by pausing when a particular phone goes away.
export function essentialPlayer(room) {
  if (room.phase !== 'play' || room.sharedPhone) return
  const { card, game } = room
  if (room.performance) return room.performance.stealer ?? room.performance.performer
  if (game === 'draw') return room.drawer
  if (game === 'picture') return activeGuide(room)
  if (game === 'potato') return card.holder
  if (game === 'brain' && card.stage === 'solve') return card.guesser
  if (game === 'story' && card.stage === 'compose') return card.writer
  if (game === 'imposter' && card.stage === 'steal') return card.lastGuess?.id
  if (['mood','spotlight'].includes(game)) {
    if (room.players.some(p => p.id === card.featured && p.answer === undefined)) return card.featured
  }
  if ((game === 'jobs' && card.stage === 'pitch') || (game === 'tales' && card.stage === 'tell') ||
    (game === 'edit' && card.stage === 'edit') || game === 'plot') return room.order?.[room.round - 1]
}
