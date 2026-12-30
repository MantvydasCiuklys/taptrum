import { hasSpareQuestion } from './deal.mjs'
import { check } from './validation.mjs'

const controls = (room, seat) => seat === room.host || seat.id === room.remote
const limit = 2
const attempts = (room, seat) => Math.max(0, limit - (room.challenges?.[seat.id] ?? 0))

// Keep a small, single-round rollback point before scoring. Never roll
// back the deck cursor, so a disputed question still counts as seen.
export function prepareReview(room, total) {
  if (room.game !== 'quiz' && room.game !== 'vault') return
  const before = {
    players: room.players.map(({ id, score, matchStats, feats }) => ({
      id, score, stats: matchStats && { ...matchStats }, brains: feats?.brains,
    })),
    adaptive: room.adaptive,
  }
  if (room.game === 'vault') {
    before.vault = { ...room.vault }
    before.team = { ...room.team }
  }
  room.questionReview = {
    before, requests: [], last: room.round === total,
    replace: !room.replacement && hasSpareQuestion(room, total - room.round),
  }
}

export function questionPending(room) {
  return room.phase === 'reveal' && !room.questionReview?.decision && !!room.questionReview?.requests.length
}

// Only the host and delegated controller receive a count. Guests see
// their own challenge status, never another player's request or budget.
export function reviewView(room, seat) {
  const { questionReview: review } = room
  if (room.phase !== 'reveal' || !review) return
  if (review.decision) return { state: review.decision }
  if (controls(room, seat)) return { state: 'control', requests: review.requests.length, replace: review.replace }
  if (room.players.includes(seat) && seat.token !== null && seat.id !== room.host.playerId) {
    const state = review.requests.includes(seat.id) ? 'requested' : 'guest'
    return { state, left: attempts(room, seat) }
  }
}

export function challengeQuestion(room, seat) {
  const view = reviewView(room, seat)
  check(view?.state === 'guest', 'This question can’t be challenged.')
  check(view.left > 0, 'You’ve used both challenges this game.')
  const counts = room.challenges ??= {}
  counts[seat.id] = (counts[seat.id] ?? 0) + 1
  room.questionReview.requests.push(seat.id)
}

export function decideReview(room, decision) {
  const { questionReview: review } = room
  check(room.phase === 'reveal' && review && !review.decision, 'That question is closed.')
  check(decision === 'keep' || decision === 'void' || (decision === 'replace' && review.replace),
    'Choose an available review option.')
  if (decision !== 'keep') {
    const { before } = review
    for (const p of room.players) {
      const old = before.players.find(previous => previous.id === p.id)
      if (!old) continue
      p.score = old.score
      p.gain = 0
      p.matchStats = old.stats
      if (p.feats) {
        if (old.brains === undefined) delete p.feats.brains
        else p.feats.brains = old.brains
      }
    }
    room.adaptive = before.adaptive
    if (before.vault) {
      room.vault = before.vault
      room.team = before.team
      // The bank must still settle if the final question is discarded.
      if (review.last && decision === 'void') {
        room.vault.bank += room.vault.pot
        room.vault.pot = 0
      }
    }
  }
  room.questionReview = { decision }
}
