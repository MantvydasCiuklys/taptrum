import { randomInt, shuffle } from './deal.mjs'
import { check } from './validation.mjs'
import { raceLeg } from '../shared/wake.mjs'

const speeds = [1, 2, 3, 4, 5, 6, 7]
const hand = deck => deck.speeds.slice(0, 3).sort((a, b) => a - b)

// The previous opening stays on the private seat so a rematch never
// starts with exactly the same three speeds, even after a game switch.
function newDeck(player) {
  const deck = {speeds:shuffle(speeds), used:[]}
  if (hand(deck).join() === player.wakeOpening) {
    deck.speeds.push(deck.speeds.shift())
  }
  player.wakeOpening = hand(deck).join()
  return deck
}

// Choose the ferry route from the public race board alone. A stop is
// reachable if a boat has yet to play the speed that lands one behind it.
// Cover as many players as possible, then favor routes with two choices.
function ferryRoute(boats) {
  const possible = boats.map(({position, used}) =>
    speeds.filter(speed => !used.includes(speed)).map(speed => position + speed + 1))
  const stops = [...new Set(possible.flat())].sort((a,b) => a - b)
  let best = 0
  const routes = []
  for (const [i, first] of stops.entries()) {
    for (const second of stops.slice(i + 1)) {
      let score = 0
      for (const options of possible) {
        const a = options.includes(first), b = options.includes(second)
        if (a || b) score += boats.length + 1
        if (a && b) score++
      }
      if (score > best) {
        best = score
        routes.length = 0
      }
      if (score === best) routes.push([first, second])
    }
  }
  return routes.length ? { stops:routes[randomInt(routes.length)] } : undefined
}

export function wakeDeal(room) {
  const crew = room.players.filter(p => p.token !== null)
  if (room.round === 1) {
    room.regatta = Object.fromEntries(crew.map(p => [p.id, newDeck(p)]))
  }
  const boats = crew.map(({id, score}) => ({id, position:score / 100, used:[...room.regatta[id].used]}))
  // The opening leg teaches the ordinary race. Small groups need more
  // chances to catch a wake. A full fleet gets one ferry crossing.
  const crossing = room.round > 1 && (boats.length <= 3 || room.round === 2 ||
    (boats.length <= 6 && room.round === 4))
  return {boats, ferry:crossing ? ferryRoute(boats) : undefined}
}

export function wakeSubmit({regatta}, player, speed) {
  const deck = regatta[player.id]
  check(player.token !== null && deck && hand(deck).includes(speed), 'Choose one of your three speeds.')
  player.answer = speed
}

export function wakeScore({card, players, regatta}) {
  const picks = Object.fromEntries(players.map(p => [p.id, p.answer]))
  if (card.ferry) card.ferry.at ??= card.ferry.stops[randomInt(2)]
  card.moves = raceLeg(card.boats, picks, card.ferry?.at)
  for (const {id, speed, boost} of card.moves) {
    if (!speed) continue
    const deck = regatta[id]
    deck.speeds.splice(deck.speeds.indexOf(speed), 1)
    deck.used.push(speed)
    players.find(p => p.id === id).gain = (speed + boost) * 100
  }
}

export function wakeView({card, regatta}, seat, reveal) {
  const wake = {boats:card.boats}
  if (card.ferry) wake.ferry = reveal ? card.ferry : { stops:card.ferry.stops }
  if (reveal) {
    wake.moves = card.moves
    wake.launchAt = card.launchAt
  } else if (regatta[seat.id] && seat.token !== null) {
    wake.hand = hand(regatta[seat.id])
  }
  return {prompt:'', wake, answer:seat.answer}
}
