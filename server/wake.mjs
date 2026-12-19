import { shuffle } from './deal.mjs'
import { check } from './validation.mjs'
import { raceLeg } from '../shared/wake.mjs'

const hand = deck => deck.speeds.slice(0, 3).sort((a, b) => a - b)

// The previous opening stays on the private seat so a rematch never
// starts with exactly the same three speeds, even after a game switch.
function newDeck(player) {
  const deck = {speeds:shuffle([1, 2, 3, 4, 5, 6, 7]), used:[]}
  if (hand(deck).join() === player.wakeOpening) {
    deck.speeds.push(deck.speeds.shift())
  }
  player.wakeOpening = hand(deck).join()
  return deck
}

export function wakeDeal(room) {
  const crew = room.players.filter(p => p.token !== null)
  if (room.round === 1) {
    room.regatta = Object.fromEntries(crew.map(p => [p.id, newDeck(p)]))
  }
  const boats = crew.map(({id, score}) => ({id, position:score / 100, used:[...room.regatta[id].used]}))
  return {boats}
}

export function wakeSubmit({regatta}, player, speed) {
  const deck = regatta[player.id]
  check(player.token !== null && deck && hand(deck).includes(speed), 'Choose one of your three speeds.')
  player.answer = speed
}

export function wakeScore({card, players, regatta}) {
  const picks = Object.fromEntries(players.map(p => [p.id, p.answer]))
  card.moves = raceLeg(card.boats, picks)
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
  if (reveal) {
    wake.moves = card.moves
    wake.launchAt = card.launchAt
  } else if (regatta[seat.id] && seat.token !== null) {
    wake.hand = hand(regatta[seat.id])
  }
  return {prompt:'', wake, answer:seat.answer}
}
