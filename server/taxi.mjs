import { taxiControls } from '../shared/taxi.mjs'
import { games } from '../shared/games.mjs'
import { randomInt, shuffle } from './deal.mjs'
import { check } from './validation.mjs'

const stops = [
  'Arcade', 'Aquarium', 'Art gallery', 'Bakery', 'Beach', 'Botanic garden', 'Bowling alley',
  'Bus station', 'Castle', 'Cinema', 'Circus', 'Clock tower', 'Coffee shop', 'Concert hall',
  'Courthouse', 'Diner', 'Ferris wheel', 'Ferry port', 'Flower market', 'Football stadium',
  'Grand hotel', 'Harbor', 'Hospital', 'Ice rink', 'Jazz club', 'Library', 'Lighthouse',
  'Museum', 'Night market', 'Observatory', 'Opera house', 'Palace', 'Park', 'Pizzeria',
  'Planetarium', 'Pool', 'Post office', 'Race track', 'Shopping mall', 'Ski lift', 'Skate park',
  'Surf shop', 'Town hall', 'Toy shop', 'Train station', 'University', 'Water park', 'Zoo',
]
// Keep the final destination a two-person puzzle. The driver needs the
// navigator's terminal even when everyone knows they're at the airport.
const terminals = [...'ABCDEFGHJKLMNPQRST'].map(letter => 'Terminal ' + letter)
const refill = (deck, remaining = []) => [...remaining, ...shuffle(deck.filter(item => !remaining.includes(item)))]
const streets = [
  'Bay', 'Beach', 'Birch', 'Bridge', 'Cedar', 'Cloud', 'Dock', 'Dove', 'Elm', 'Fox', 'Glass',
  'Gold', 'Hill', 'Ivy', 'King', 'Lake', 'Lime', 'Main', 'Maple', 'Mint', 'Moon', 'North',
  'Oak', 'Palm', 'Pearl', 'Pine', 'River', 'Rose', 'Ruby', 'Sea', 'Sky', 'Snow', 'Sun',
  'Tower', 'Union', 'Vale', 'West', 'Willow', 'York',
]
const online = p => p && p.token !== null && (!!p.socket || p.connected === true)
const gearCount = taxiControls.length - 2

export function taxiDeal(room) {
  // Carry the unused destinations (including decoys) into the next game.
  // Refilling only at its start also rules out repeats within a single run.
  const players = room.players.filter(p => p.token !== null)
  if (room.round === 1 || !room.taxiRoute) {
    const previous = room.taxiRoute
    room.taxiRoute = {
      stops: refill(stops, previous?.stops), terminals: refill(terminals, previous?.terminals),
      gear: randomInt(gearCount), next: previous?.next,
    }
  }
  const route = room.taxiRoute
  const road = []
  for (const street of shuffle(streets)) {
    if (!road.some(name => name[0] === street[0])) road.push(street)
    if (road.length === 3) break
  }
  const offset = Math.max(0, players.findIndex(player => player.id === route.next))
  // Keep a console for a returning player, but give live callers the first
  // two jobs whenever possible. A dropped caller mid-turn uses dispatch.
  const rotated = [...players.slice(offset), ...players.slice(0,offset)]
  const ordered = [...rotated.filter(online), ...rotated.filter(p => !online(p))]
  route.next = ordered[1]?.id
  const crew = ordered.map(({id},i)=>({
    id, control: i < 2 ? i : 2 + (route.gear + i - 2 + 2 * (room.round - 1)) % gearCount,
    values: i === 0 ? [0,1,2] : shuffle([0,1,2]),
  }))
  const airport = room.round === (room.lengths?.taxi ?? games.taxi.rounds)
  const deck = airport ? route.terminals : route.stops
  return { road, destinations:deck.splice(0,3), target:randomInt(3), crew }
}

export function taxiSubmit({card}, player, value) {
  check(card.crew.some(c => c.id === player.id), 'You’re not in this taxi.')
  check(Number.isInteger(value) && value >= 0 && value <= 2, 'Choose one of the three settings.')
}

export function taxiScore(room) {
  const { crew, target } = room.card
  const team = room.team ??= { hits:0, total:0, perfect:0 }
  const results = crew.flatMap(({ id, control, values }) => {
    const player = room.players.find(p => p.id === id)
    if (!player || (!online(player) && player.answer === undefined)) return []
    return [{ id, control, answer:player.answer, correct:values[target] }]
  })
  const hits = results.filter(r => r.answer === r.correct).length
  team.total += results.length
  team.hits += hits
  if (hits && hits === results.length) team.perfect++
  room.card.results = results
}

export function taxiView(room, seat, reveal) {
  const { crew, target, destinations, road, results } = room.card
  const taxi = { road, crew:crew.map(({id,control})=>({id,control})) }
  const view = { prompt:'', team:room.team, taxi }
  if (reveal) {
    Object.assign(taxi, { target, results, destination:destinations[target] })
    return view
  }
  const mine = crew.find(c => c.id === seat.id)
  if (!mine) return view
  const available = index => online(room.players.find(p => p.id === crew[index]?.id))
  const job = { control:mine.control, values:mine.values }
  // The host and the TV never see a private map. Dispatch fills in the
  // missing call on the receiving phone while a key player reconnects.
  if (mine.control === 0) {
    job.map = destinations
    if (!available(1)) job.stop = destinations[target]
  } else {
    if (mine.control === 1) job.stop = destinations[target]
    if (!available(0)) job.street = road[target]
  }
  taxi.job = job
  if (seat.answer !== undefined) view.answer = seat.answer
  return view
}
