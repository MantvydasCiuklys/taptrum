import { signals } from '../shared/signals.mjs'
import { timingPoints } from '../shared/estimate.mjs'
import { randomInt, shuffle } from './deal.mjs'
import { check } from './validation.mjs'

const targets = Array.from({ length: 58 }, (_, i) => 2400 + 100 * i)

export function arcadeDeal(room) {
  if (room.game === 'recall') {
    const sequence = []
    const length = Math.min(9, 3 + room.round)
    while (sequence.length < length) {
      const tile = randomInt(9) + 1
      if (tile !== sequence.at(-1)) sequence.push(tile)
    }
    return { pattern: sequence.join('') }
  }
  if (room.game === 'interval') {
    room.usedTargets ??= []
    const available = targets.filter(ms => !room.usedTargets.includes(ms))
    check(available.length, 'All time targets have been played.')
    const targetMs = available[randomInt(available.length)]
    room.usedTargets.push(targetMs)
    return { targetMs }
  }

  // A single shuffled ring gives every participant one instruction to give
  // and one to receive. A lone remaining player cannot call themselves.
  const active = room.players.filter(p => p.socket || p.connected)
  if (active.length < 2) return { calls: [] }
  const order = shuffle(active.map(p => p.id))
  const symbols = shuffle(signals)
  const calls = order.map((from, i) => {
    const next = (i + 1) % order.length
    const symbol = symbols[i]
    // The grid belongs to the recipient. Omit their outgoing instruction
    // so they won't mistake what they are saying for what they need to tap.
    const decoys = signals.filter(name => name !== symbol && name !== symbols[next])
    const choices = shuffle([symbol, ...shuffle(decoys).slice(0, 5)])
    return { from, to: order[next], symbol, choices }
  })
  return { calls }
}

function callResults({ card, players }) {
  return card.calls.map(({ from, to, symbol, choices }) => {
    const answer = players.find(p => p.id === to)?.answer
    const chosen = choices[answer]
    const result = { from, to, symbol, correct: chosen === symbol }
    if (chosen !== undefined) result.chosen = chosen
    return result
  })
}

export function arcadeView(room, seat, reveal) {
  if (!room.card) return {}
  if (room.game === 'recall') return { pattern: room.card.pattern }
  if (room.game === 'interval') return { targetMs: room.card.targetMs }
  const team = room.team ?? { hits: 0, total: 0, perfect: 0 }
  if (reveal) return { team, calls: callResults(room) }
  const outgoing = room.card.calls.find(c => c.from === seat.id)
  const incoming = room.card.calls.find(c => c.to === seat.id)
  if (!outgoing || !incoming) return { team }
  return { team, call: { id: outgoing.to, symbol: outgoing.symbol }, choices: incoming.choices }
}

export function arcadeSubmit(room, player, value) {
  if (room.game === 'recall') {
    check(typeof value === 'string' && /^[1-9]{4,9}$/.test(value) && value.length === room.card.pattern.length, 'Complete the sequence.')
    return
  }
  if (room.game === 'interval') {
    check(Number.isInteger(value) && value >= 0 && value <= 180_000, 'Hold for up to three minutes.')
    return
  }
  const incoming = room.card.calls.find(c => c.to === player.id)
  check(incoming, 'You can join the next round.')
  check(Number.isInteger(value) && value >= 0 && value < incoming.choices.length, 'Choose a symbol.')
}

export function arcadeScore(room) {
  if (room.game === 'recall') {
    const pattern = room.card.pattern
    for (const p of room.players) {
      if (!p.answer) continue
      const matches = [...p.answer].filter((tile, i) => tile === pattern[i]).length
      p.gain = 150 * matches + (p.answer === pattern ? 300 : 0)
    }
    return
  }
  if (room.game === 'interval') {
    const distance = p => Math.abs(p.answer - room.card.targetMs)
    const guesses = room.players.filter(p => Number.isInteger(p.answer))
    const best = Math.min(...guesses.map(distance))
    for (const p of guesses) p.gain = timingPoints(distance(p), best)
    return
  }

  // Keep the original calls through disconnects. Missing taps count as
  // misses, and an empty round never earns a perfect-round bonus.
  const results = callResults(room)
  const hits = results.filter(c => c.correct).length
  room.team ??= { hits: 0, total: 0, perfect: 0 }
  room.team.hits += hits
  room.team.total += results.length
  if (hits > 0 && hits === results.length) room.team.perfect++
}
