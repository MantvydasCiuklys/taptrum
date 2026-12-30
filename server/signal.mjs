import { signalColors, signals } from '../shared/signals.mjs'
import { shuffle } from './deal.mjs'

const online = p => !!p && !p.resting && p.token !== null && (p.connected || p.socket)
const colors = Object.keys(signalColors)

// Every player gives and receives exactly one call. Prefer a new recipient
// in recent rounds, even on a rematch. Reversing the last complete ring
// guarantees a change with three or more players on an unchanged roster.
function ring(ids, prior) {
  const recent = prior.map(order => new Map(order.map((id, i) => [id, order[(i + 1) % order.length]])))
  if (!recent.length || ids.length < 3) return shuffle(ids)
  let best = ids, low = Infinity
  for (let pass = 0; pass < 20 && low; pass++) {
    const reverse = pass === 19 && prior[0].length === ids.length && prior[0].every(id => ids.includes(id))
    const order = reverse ? prior[0].slice().reverse() : shuffle(ids)
    let cost = 0
    for (const [i, from] of order.entries()) {
      const to = order[(i + 1) % order.length]
      const age = recent.findIndex(mapping => mapping.get(from) === to)
      if (age >= 0) cost += [100, 4, 1][age]
    }
    if (cost < low) {
      best = order
      low = cost
    }
  }
  return best
}

// Present a complete grid of combinations. Hearing only one of the two
// words never singles out the right button. The caller's outgoing icons
// stay out of their own grid.
function grid(mode, [first, second], outgoing) {
  const extra = shuffle(signals.filter(s => s !== first && s !== second && !outgoing.includes(s)))
  if (mode === 'symbol') return shuffle([first, ...extra.slice(0, 5)])
  if (mode === 'color') {
    const palette = [first, ...shuffle(colors.filter(c => c !== first)).slice(0, 2)]
    return shuffle(palette.flatMap(color => [second, extra[0]].map(icon => color+' '+icon)))
  }
  return shuffle([first, extra[0]].flatMap(a => [second, extra[1], extra[2]].map(b => a+' + '+b)))
}

export function signalRound(room) {
  const active = room.players.filter(online).map(p => p.id)
  if (active.length < 2) return { calls: [] }
  const { orders = [], icons = [] } = room.signalMemory ?? {}
  const order = ring(active, orders)
  const signalMode = ['symbol','color','pair'][(room.round-1) % 3]
  // Up to 24 distinct icons in a round. Use the full set first and
  // never bring back one of the last 30, even in a twelve-person room.
  const fresh = shuffle(signals.filter(name => !icons.includes(name)))
  const deck = [...fresh, ...shuffle(icons.slice(0, -30))]
  const palette = shuffle(colors)
  const drawn = deck.slice(0, active.length * (signalMode === 'pair' ? 2 : 1))
  room.signalMemory = {
    orders: [order, ...orders.slice(0, 2)],
    icons: [...icons.filter(name => !drawn.includes(name)), ...drawn],
  }
  const words = order.map((_, i) => signalMode === 'pair' ? [drawn[i], drawn[i + order.length]] :
    signalMode === 'color' ? [palette[i % palette.length], drawn[i]] : [drawn[i]])
  const calls = order.map((from, i) => {
    const next = (i + 1) % order.length
    const symbol = words[i].join(signalMode === 'pair' ? ' + ' : ' ')
    const choices = grid(signalMode, words[i], words[next])
    return { from, to: order[next], symbol, choices }
  })
  return { calls, signalMode }
}

// Derive cover from live presence. No copy of a private cue survives its
// caller reconnecting, the recipient tapping, or the round changing.
export function backupCall({ players, card }, seat) {
  if (!players.includes(seat) || !online(seat) || seat.answer === undefined) return
  const live = new Map(players.filter(online).map(p => [p.id, p]))
  const helpers = card.calls.filter(c => live.get(c.from)?.answer !== undefined)
  for (const { from, to, symbol } of card.calls) {
    if (live.has(from) || !live.has(to) || live.get(to).answer !== undefined) continue
    const helper = helpers.shift()
    if (!helper) break
    if (helper.from === seat.id && seat.id !== to) return { id: to, symbol }
  }
}
