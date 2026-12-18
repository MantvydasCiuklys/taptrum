import { randomInt, shuffle } from './deal.mjs'
import { check } from './validation.mjs'

const present = p => p && p.token !== null && (p.connected || p.socket)
const available = p => present(p) && p.answer === undefined

function swap(seats, i, j) {
  const other = seats[i]
  seats[i] = seats[j]
  seats[j] = other
}

function achieved(seats, { pair, together }) {
  const gap = Math.abs(seats.indexOf(pair[0]) - seats.indexOf(pair[1]))
  return (gap === 1 || gap === seats.length - 1) === together
}

export function tableDeal(room) {
  // An empty chair can block a whole alliance's goal. Deal to connected
  // guests, then preserve that arrangement for the rest of the round.
  const seats = shuffle(room.players.filter(present).map(p => p.id))
  check(seats.length >= 4, 'You need at least four players.')

  // Start with a solution reachable through disjoint swaps. Exchanging
  // chairs 1 and 2, 3 and 4, etc. breaks every original 0–1, 2–3, ...
  // neighbor pair and creates new ones in those same slots. Each wish
  // starts unmet and all can succeed together, even at an odd-sized table.
  const solution = [...seats]
  for (let i = 1; i + 1 < seats.length; i += 2) swap(solution, i, i + 1)
  const offset = randomInt(2)
  const wishes = shuffle(Array.from({ length: Math.floor(seats.length / 2) }, (_, i) => (i + offset) % 2 === 0))
  const goals = wishes.map((together, i) => {
    const pair = (together ? solution : seats).slice(2 * i, 2 * i + 2)
    // These first occupants are distinct. Every alliance can negotiate
    // directly over at least one of its own chairs.
    return { allies: [pair[0]], pair: shuffle(pair), together }
  })
  const partners = shuffle(seats.filter(id => !goals.some(goal => goal.allies.includes(id))))
  for (const goal of goals) goal.allies.push(partners.pop())
  if (partners.length) goals[randomInt(goals.length)].allies.push(partners.pop())
  for (const goal of goals) goal.allies = shuffle(goal.allies)
  // Rotate the diagram so the first displayed chair has no special role.
  const start = randomInt(seats.length)
  return {
    seats: [...seats.slice(start), ...seats.slice(0, start)],
    goals: shuffle(goals), swaps: [], offers: [], serial: randomInt(2 ** 30),
  }
}

export function tableView(room, seat, reveal) {
  const { seats, goals, swaps, offers } = room.card
  const table = { seats, swaps }
  const visible = goal => ({ ...goal, met: achieved(seats, goal) })
  const mine = goals.find(goal => goal.allies.includes(seat.id))
  if (mine) table.goal = visible(mine)
  if (reveal) table.goals = goals.map(visible)
  else if (mine) {
    table.incoming = offers.filter(o => o.to === seat.id)
    table.outgoing = offers.find(o => o.from === seat.id)
  }
  return { table }
}

export function tableMove(room, player, action) {
  check(room.game === 'table' && room.phase === 'play' && room.round === action.round &&
    room.pausedAt == null && room.endAt > Date.now(), 'This round has ended.')
  const { card, players } = room
  check(card.seats.includes(player.id) && available(player), 'Your seat isn’t available for a trade.')
  const { op, to, id } = action
  if (op === 'stay') {
    player.answer = 'stay'
    return
  }
  if (op === 'offer') {
    check(player.id !== to && card.seats.includes(to) && available(players.find(p => p.id === to)), 'Choose another available guest.')
    check(!card.offers.some(o => o.from === player.id), 'Cancel your current offer first.')
    check(!card.offers.some(o => o.from === to && o.to === player.id), 'That guest already offered you a swap.')
    card.offers.push({ id: ++card.serial, from: player.id, to })
    return
  }

  // A replacement offer between the same people needs fresh consent.
  check(['accept', 'decline', 'cancel'].includes(op), 'Choose how to respond.')
  const offer = card.offers.find(o => o.id === id)
  check(offer && player.id === (op === 'cancel' ? offer.from : offer.to), 'That offer is no longer available.')
  if (op === 'accept') {
    const sender = players.find(p => p.id === offer.from)
    check(available(sender), 'That guest is no longer available.')
    swap(card.seats, card.seats.indexOf(sender.id), card.seats.indexOf(player.id))
    sender.answer = player.id
    player.answer = sender.id
    card.swaps.push([sender.id, player.id])
  }
  card.offers = card.offers.filter(o => o !== offer)
}

// Called after each action and presence change. Losing a connection
// revokes consent, including during a break. A lone guest can't trade.
export function tableSettled(room) {
  const players = room.players.filter(p => room.card.seats.includes(p.id))
  const free = new Set(players.filter(available).map(p => p.id))
  room.card.offers = room.card.offers.filter(o => free.has(o.from) && free.has(o.to))
  // A short reload revokes the offer but needn't end the negotiation.
  const returning = players.filter(p => p.answerGrace).length
  return free.size + returning < 2 && players.some(present)
}

export function tableScore(room) {
  const { seats, goals } = room.card
  room.card.offers = []
  for (const goal of goals) {
    if (!achieved(seats, goal)) continue
    for (const player of room.players) {
      if (player.token !== null && goal.allies.includes(player.id)) player.gain = 1000
    }
  }
}
