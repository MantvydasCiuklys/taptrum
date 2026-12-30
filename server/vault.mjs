import { games } from '../shared/games.mjs'
import { deal, randomInt } from './deal.mjs'
import { check } from './validation.mjs'
import { unlinkedVotes } from './ballots.mjs'

export function vaultDeal(room) {
  room.vault ??= { bank: 0, pot: 0 }
  room.team ??= { hits: 0, total: 0, perfect: 0 }
  return { ...deal(room), stage: 'guess', guesses: {}, ballots: {} }
}

export function vaultView(room, seat, reveal) {
  const { card, team } = room
  // A phone can review its own sealed choice after the stage changes.
  // Only the names of other respondents become public during backing.
  const vault = { ...room.vault, eligible: Object.keys(card.guesses) }
  const guess = card.stage === 'guess' ? seat.answer : card.guesses[seat.id]
  if (guess !== undefined) vault.guess = guess
  if (Object.hasOwn(card.ballots, seat.id)) vault.banking = card.ballots[seat.id]
  if (reveal) Object.assign(vault, card.outcome, {
    guesses: card.guesses, ballots: unlinkedVotes(Object.values(card.ballots)),
  })
  return { vault, team }
}

export function vaultSubmit(room, player, value, bank) {
  const { card, vault } = room
  if (card.stage === 'guess') {
    check(Number.isInteger(value) && value >= 0 && value < card.choices.length, 'Choose an answer.')
    return
  }
  check(typeof value === 'string' && Object.hasOwn(card.guesses, value), 'Back someone who submitted an answer.')
  if (vault.pot > 0) {
    check(typeof bank === 'boolean', 'Choose whether to bank the points or risk the pot.')
    card.ballots[player.id] = bank
  }
}

// Choose once on the server. Every screen and every reconnect sees the
// same tie-break. No backing votes means any sealed answer can be used.
function selectGuest(players, guesses) {
  const counts = new Map()
  for (const { answer } of players) {
    if (answer !== undefined) counts.set(answer, (counts.get(answer) ?? 0) + 1)
  }
  const high = Math.max(0, ...counts.values())
  const pool = Object.keys(guesses).filter(id => (counts.get(id) ?? 0) === high)
  if (!pool.length) return {}
  const result = { selected: pool[randomInt(pool.length)] }
  if (high > 0 && pool.length > 1) result.tied = pool
  return result
}

export function bankPot(vault) {
  vault.bank += vault.pot
  vault.pot = 0
}

export function vaultScore(room) {
  const { card, players, vault, team } = room
  const selection = selectGuest(players, card.guesses)
  const won = selection.selected !== undefined && card.guesses[selection.selected] === card.correct
  const previousPot = vault.pot
  const ballots = Object.values(card.ballots)
  // Risk requires a strict majority. Ties and missed ballots default to
  // saving the old pot before checking the current question.
  const risk = previousPot > 0 && ballots.filter(b => !b).length > ballots.length / 2
  const banked = previousPot > 0 && !risk
  const stake = risk ? 1000 : 500
  if (banked) bankPot(vault)
  vault.pot = won ? vault.pot + stake : 0
  if (room.round === (room.lengths?.vault ?? games.vault.rounds)) bankPot(vault)
  card.outcome = { ...selection, won, previousPot, banked, stake }

  team.total++
  if (won) team.hits++
  const participants = players.filter(p => p.connected || p.socket || Object.hasOwn(card.guesses, p.id))
  if (won && participants.every(p => card.guesses[p.id] === card.correct)) team.perfect++
}
