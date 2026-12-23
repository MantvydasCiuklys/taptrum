import { rankFocus, rankRecap, rankResult, unanimous } from '../shared/rank.mjs'
import { shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'

export function rankDeal(room) {
  const [{ prompt, topic, items }] = take(room, 1)
  return { stage: 'rank', prompt, category: topic, items: shuffle(items).slice(0, 4) }
}

export function rankEligible({ card }, player) {
  return player.token !== null && (card.stage === 'rank' || Object.hasOwn(card.initial, player.id))
}

export function rankSubmit(room, player, value) {
  check(rankEligible(room, player), 'Only people who ranked the objects can revise their order.')
  check(typeof value === 'string' && /^[0-3]{4}$/.test(value) && new Set(value).size === 4,
    'Rank each object exactly once.')
}

export function openRevision(room) {
  const { card, players } = room
  // Capture every submitted order before the ordinary stage reset clears
  // answers, including ballots from players who have since left.
  const voters = players.filter(p => p.answer !== undefined)
  card.initial = Object.fromEntries(voters.map(p => [p.id, p.answer]))
  const orders = Object.values(card.initial)
  card.discussion = rankFocus(orders)
  card.stage = 'revise'
  return !unanimous(orders) && voters.some(p => p.token !== null)
}

export function rankScore(room) {
  const { card, players } = room
  // The original voters define both groups. Missing revisions keep the
  // initial order even when a participant leaves during the discussion.
  const answers = new Map(players.map(p => [p.id, p.answer]))
  const revisions = Object.keys(card.initial).map(id => answers.get(id))
  card.result = rankResult(card.items, Object.values(card.initial), revisions)
  room.recap = rankRecap(room.recap, card.result)
}

export function rankView({ card, recap }, seat, reveal) {
  const { prompt, category, stage, items } = card
  const review = { items }
  const view = { prompt, category, stage, review }
  if (seat.answer !== undefined) view.answer = seat.answer
  if (stage === 'revise') {
    Object.assign(review, card.discussion)
    if (Object.hasOwn(card.initial, seat.id)) review.previous = card.initial[seat.id]
  }
  if (reveal) {
    Object.assign(review, card.result)
    // Players compare their own order with the group's, changed or not.
    if (Object.hasOwn(card.initial ?? {}, seat.id)) review.previous = card.initial[seat.id]
    view.recap = recap
  }
  return view
}
