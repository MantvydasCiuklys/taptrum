import { shuffle } from './deal.mjs'
import { check } from './validation.mjs'

const colours = ['Blue', 'Coral', 'Yellow']
const stickers = ['Star', 'Bolt', 'Heart', 'Moon']
const labels = [...colours, ...stickers, 'Strap', 'No strap']
const slots = Array.from({ length: 12 }, (_, i) => i)
const active = p => !p.resting && p.token !== null && !!(p.socket || p.connected)

function rulesFor(belt, quota) {
  const rules = []
  const unique = new Set()
  const add = (text, test) => {
    const matches = slots.filter(i => test(belt[i]))
    if (matches.length <= quota || matches.length > Math.max(3, 2 * quota)) return
    const key = matches.join(',')
    if (unique.has(key)) return
    rules.push({ text, matches })
    unique.add(key)
  }
  for (let a = 0; a < labels.length; a++) {
    const name = labels[a]
    const has = bag => bag.includes(a)
    add(name, has)
    for (let b = 0; b < labels.length; b++) {
      if (a === b) continue
      const other = labels[b].toLowerCase()
      if (a < b && b < 7 && b >= 3) {
        add(name + ' or ' + other, bag => has(bag) || bag.includes(b))
      }
      if (b >= 7 && a < 7) {
        add(name + ' + ' + other, bag => has(bag) && bag.includes(b))
      }
      if (a < 7 && b < 7 && (a < 3) !== (b < 3)) {
        add(name + (b < 3 ? ', not ' : ', no ') + other, bag => has(bag) && !bag.includes(b))
      }
    }
  }
  return rules
}

// One matching vertex for each place on an inspector’s cart. Finding a
// free bag may require moving someone else's earlier claim to a new bag.
export function solveBelt(rules, quota) {
  const owners = Array(12).fill(null)
  function place(person, seen) {
    for (const i of rules[person].matches) {
      if (seen.has(i)) continue
      seen.add(i)
      if (owners[i] === null || place(owners[i], seen)) {
        owners[i] = person
        return true
      }
    }
    return false
  }
  for (let person = 0; person < rules.length; person++) {
    for (let j = 0; j < quota; j++) if (!place(person, new Set())) return
  }
  return owners
}

function assign(belt, players, quota) {
  const pool = rulesFor(belt, quota)
  for (let attempt = 0; attempt < 50; attempt++) {
    const rules = shuffle(pool).slice(0, players.length)
    const shared = slots.map(i => rules.filter(r => r.matches.includes(i)).length)
    if (players.length === 2 && shared.filter(n => n > 1).length < 3) continue
    if (rules.some(rule => rule.matches.every(i => shared[i] === 1))) continue
    if (solveBelt(rules, quota)) return rules
  }
  // Keep overlap even in the fallback. Seven inspectors split over
  // three sticker types so no one gets a column all to themselves.
  const width = players.length === 7 ? 3 : 4
  return players.map((_, i) => {
    const sticker = stickers[i % width]
    const text = quota === 1 ? sticker + ', not ' + colours[(Math.floor(i / width) + 1) % 3].toLowerCase() :
      quota === 2 ? labels[i] :
      players.length === 4 ? [stickers[i % 2], stickers[2 + Math.floor(i / 2)].toLowerCase()].join(' or ') :
      colours[i] + ' or star'
    return pool.find(rule => rule.text === text)
  })
}

export function bagsDeal(room) {
  const players = room.players.filter(active)
  const quota = Math.min(4, Math.floor(12 / players.length))
  const straps = shuffle(slots.map(i => i % 2 ? 7 : 8))
  const belt = shuffle(slots.map(i => [Math.floor(i / 4), 3 + i % 4, straps[i]]))
  const rules = assign(belt, players, quota)
  // Rules are unique within each deal. Trading a repeated rule with
  // a neighbour leaves both players with a new rule and keeps the solution.
  for (let i = 0; i < players.length; i++) {
    if (room.lastRules?.[players[i].id] !== rules[i].text) continue
    const j = (i + 1) % players.length
    const swap = rules[i]
    rules[i] = rules[j]
    rules[j] = swap
  }
  const seats = Object.fromEntries(players.map((p, i) => [p.id, rules[i]]))
  room.lastRules = Object.fromEntries(players.map((p, i) => [p.id, rules[i].text]))
  room.team ??= { hits: 0, total: 0, perfect: 0 }
  return { belt, seats, quota, tags: Array(12).fill(null), misses: 0 }
}

function progress({ card, players }) {
  const crew = players.filter(p => active(p) && Object.hasOwn(card.seats, p.id)).map(p => p.id)
  const tags = card.tags.map(id => crew.includes(id) ? id : null)
  return { tags, target: crew.length * card.quota, count: tags.filter(Boolean).length }
}

export function tagBag(room, player, { round, slot, take }) {
  check(room.game === 'bags' && room.phase === 'play' && room.round === round && room.endAt > Date.now(),
    'That belt has closed.')
  const { card } = room
  const rule = card.seats[player.id]
  check(rule && active(player), 'Join the next inspection.')
  check(Number.isInteger(slot) && slot >= 0 && slot < 12 && typeof take === 'boolean', 'Pick a bag.')
  const owner = card.tags[slot]
  const count = card.tags.filter(id => id === player.id).length
  if (!take) {
    check(owner === player.id, 'You can only release your own bags.')
    card.tags[slot] = null
    player.answer = undefined
    return
  }
  check(count < card.quota, 'Free up a spot first.')
  const other = room.players.find(p => p.id === owner)
  check(!other || !active(other), 'Someone just tagged that bag. Ask them to release it.')
  if (!rule.matches.includes(slot)) {
    card.misses++
    return { correct: false }
  }
  // A sleeping phone must not block the remaining inspectors. Keep its
  // tags on reconnect unless a teammate needed one while it was away.
  if (other) other.answer = undefined
  card.tags[slot] = player.id
  if (count + 1 === card.quota) player.answer = true
  return { correct: true }
}

export function bagsScore(room) {
  const { card, team } = room
  const { tags, target, count } = progress(room)
  const stars = !target ? 0 : count === target ? (card.misses ? 2 : 3) : count * 2 >= target ? 1 : 0
  card.report = { tags, target, count, stars }
  team.hits += stars
  team.total += 3
  if (stars === 3) team.perfect++
}

export function bagsView(room, player) {
  const { card, team } = room
  const { belt, quota, misses } = card
  const bags = { belt, quota, misses, ...(card.report ?? progress(room)) }
  const mine = card.seats[player.id]
  if (mine) bags.rule = mine.text
  return { prompt: '', bags, team }
}
