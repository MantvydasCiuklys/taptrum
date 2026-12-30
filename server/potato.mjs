import { shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'

// Rotate through one shuffled table across rounds. Starting a new round
// gives the next person in line a turn, even with 12 players on Quick.
function nextInLine(room, exclude) {
  return room.order.find(id => id !== exclude && room.players.some(p =>
    p.id === id && p.token !== null && (p.connected || p.socket)))
}

function passTo(room, card, holder) {
  room.order.splice(room.order.indexOf(holder), 1)
  room.order.push(holder)
  const [{ prompt, match, others }] = take(room, 1)
  const buttons = shuffle([match, ...shuffle(others).slice(0, 3)])
  Object.assign(card, { holder, prompt, buttons, correct:buttons.indexOf(match), misses:[], readyAt:0 })
  card.turn++
}

export function potatoDeal(room) {
  room.order ??= shuffle(room.players.map(p => p.id))
  const card = { turn:0, passes:{}, count:0, run:0, bestRun:0 }
  passTo(room, card, nextInLine(room))
  return card
}

// A deliberate exit immediately hands the potato on. A brief loss of
// signal does not forfeit a turn while the player is still in the room.
export function replaceHolder(room) {
  const { card } = room
  if (room.players.some(p => p.id === card.holder && p.token !== null)) return true
  const next = nextInLine(room, card.holder)
  if (next) passTo(room, card, next)
  return !!next
}

export function submitPotato(room, player, value) {
  const { card } = room
  check(player.id === card.holder && player.token !== null, 'Wait for the potato.')
  check(Number.isInteger(value) && value >= 0 && value < 4 && !card.misses.includes(value), 'Pick an available word.')
  const now = Date.now()
  check(now >= card.readyAt, 'Try again in a moment.')
  if (value !== card.correct) {
    card.misses.push(value)
    card.readyAt = now + 900
    card.run = 0
    return { correct:false }
  }
  const next = nextInLine(room, player.id)
  check(next, 'Waiting for someone else to reconnect.')
  card.last = { id:player.id, match:card.buttons[value] }
  card.passes[player.id] = (card.passes[player.id] ?? 0) + 1
  card.count++
  if (!card.misses.length) card.run = (card.run ?? 0) + 1
  card.bestRun = Math.max(card.bestRun ?? 0, card.run ?? 0)
  passTo(room, card, next)
  return { correct:true }
}

export function scorePotato({card,players}) {
  for (const p of players) {
    const passes = card.passes[p.id] ?? 0
    p.gain = passes * 100 + (passes && p.id !== card.holder ? 200 : 0)
  }
}

export function potatoView(room, reveal) {
  const { holder, prompt, turn, buttons, misses, readyAt, count, last, passes, correct } = room.card
  const potato = { holder, turn, buttons, count, misses, last, run:room.card.run }
  if (reveal) Object.assign(potato, { correct, passes, bestRun:room.card.bestRun })
  else Object.assign(potato, { next:nextInLine(room, holder), readyAt })
  return { prompt, potato }
}
