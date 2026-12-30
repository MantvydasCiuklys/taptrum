import { canRevote } from '../shared/votes.mjs'
import { secondsFor } from '../shared/timing.mjs'
import { extensionMs } from './stages.mjs'
import { rulesFor } from './registry.mjs'
import { trackRound } from './awards.mjs'
import { check, InvalidAction } from './validation.mjs'
export { check, cleanText, InvalidAction } from './validation.mjs'

// Show each player only information they are allowed to see. In particular,
// the big screen never sees private words until the vote finishes.
export function turnView(room, seat, reveal) {
  const { card, players } = room
  const { view, detail, blank } = rulesFor(room)
  if (!card && !blank) return { prompt: '' }
  if (view) return view(room, seat, reveal)
  const submitted = players.filter(p => p.answer !== undefined).map(p => [p.id, p.answer])
  return {
    prompt: '',
    ...(seat.answer !== undefined ? { answer: seat.answer } : {}),
    ...(card.stage ? { stage: card.stage } : {}),
    ...(reveal ? { answers: Object.fromEntries(submitted) } : {}),
    ...detail?.(room, seat, reveal),
  }
}

// Extra time keeps submissions open without replenishing the speed bonus.
function speedPoints(room, remaining) {
  if (room.accuracyOnly) return 1000
  return 500 + Math.round(500 * timeLeft(room, remaining))
}

// From 1 at the start of a round to 0, without any time the host added.
function timeLeft(room, remaining) {
  const limit = secondsFor(room.game, room.settings?.[room.game]?.pace) * 1000
  return Math.min(1, Math.max(0, remaining - extensionMs * (room.extensions ?? 0)) / limit)
}

export function submit(room, player, { round, stage, value, replacement, prediction, bank, effect, second }) {
  const remaining = room.endAt - Date.now()
  check(room.phase === 'play' && room.round === round && remaining > 0, 'This round has ended.')
  check(room.card?.stage !== 'chooseWord', 'Wait for the artist to pick a word.')
  // These games also distinguish stages by the answer type or the player's role.
  const optionalStage = ['imposter', 'museum', 'tales'].includes(room.game)
  if (room.card.stage && (!optionalStage || stage !== undefined)) {
    check(stage === room.card.stage, 'The stage changed. Try again.')
  }
  check(player.id !== room.drawer && (player.answer === undefined || canRevote(room.game, room.card.stage)), 'You’ve already played this round.')
  const rules = rulesFor(room)
  const extra = { points: speedPoints(room, remaining), left: timeLeft(room, remaining), replacement, prediction, bank, effect, second }
  if (rules.answer) return rules.answer(room, player, value, extra)
  if (room.card.stage === 'write' && rules.write) {
    player.answer = rules.write(room, player, value, extra)
    return
  }
  // Never store an answer that no game has checked.
  if (!rules.submit) throw new InvalidAction('This game doesn’t take answers.')
  rules.submit(room, player, value, extra)
  player.answer = value
}

// Speed and exact-order points are calculated privately at submission. Games
// whose results depend on everyone else can only be scored at the reveal.
export function finishScoring(room, double = false) {
  rulesFor(room).score?.(room)
  trackRound(room)
  for (const p of room.players) {
    if (double) p.gain *= 2
    p.score += p.gain
  }
}
