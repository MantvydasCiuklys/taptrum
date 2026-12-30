import { randomInt, shuffle, take } from './deal.mjs'
import { passengers, stamps, stations } from './decks/train.mjs'
import { check } from './validation.mjs'

const online = p => p.token !== null && (p.socket || p.connected)

// Four different boarding stops guarantee an observation that rules out
// any one passenger. Reversing every trip gives four different exits instead.
function makeTickets(pair) {
  const reverse = randomInt(2)
  const [a,b,c] = shuffle(stamps)
  const marks = shuffle([a,a,b,pair ? b : c])
  return shuffle(marks.map((stamp, from) => {
    const to = from + 1 + randomInt(4 - from)
    return reverse ? { from: 4 - to, to: 4 - from, stamp } : { from, to, stamp }
  }))
}

// Keep only true observations that leave two or three plausible passengers.
// The exclusion lists stay on the server, even after the reveal.
function evidence(stops, tickets, correct) {
  const notes = []
  function add(text, fits, stamp = false) {
    if (!fits(tickets[correct])) return
    const out = tickets.flatMap((ticket, i) => fits(ticket) ? [] : [i])
    if (out.length === 1 || out.length === 2) notes.push({ text, out, stamp })
  }
  for (const [i, stop] of stops.entries()) {
    add(`They boarded at ${stop}.`, t => t.from === i)
    add(`They didn’t board at ${stop}.`, t => t.from !== i)
    add(`They got off at ${stop}.`, t => t.to === i)
    add(`They didn’t get off at ${stop}.`, t => t.to !== i)
    add(`They boarded before ${stop}.`, t => t.from < i)
    add(`They boarded after ${stop}.`, t => t.from > i)
    add(`They got off before ${stop}.`, t => t.to < i)
    add(`They got off after ${stop}.`, t => t.to > i)
    if (i > 0 && i < stops.length-1) {
      add(`They rode through ${stop} without getting off.`, t => t.from < i && t.to > i)
      add(`They either boarded or got off at ${stop}.`, t => t.from === i || t.to === i)
    }
    if (i + 1 < stops.length) {
      const leg = `between ${stop} and ${stops[i + 1]}`
      add(`They were on board ${leg}.`, t => t.from <= i && t.to > i)
      add(`They weren’t on board ${leg}.`, t => t.from > i || t.to <= i)
    }
  }
  add('They rode just one stop.', t => t.to - t.from === 1)
  add('They rode exactly two stops.', t => t.to - t.from === 2)
  add('They rode at least two stops.', t => t.to - t.from >= 2)
  add('They rode at least three stops.', t => t.to - t.from >= 3)
  add('They rode an odd number of stops.', t => (t.to - t.from) % 2 === 1)
  add('They rode an even number of stops.', t => (t.to - t.from) % 2 === 0)
  add('Someone else got off where they boarded.', t => tickets.some(other => other.to === t.from))
  add('Someone else boarded where they got off.', t => tickets.some(other => other.from === t.to))
  for (const stamp of new Set(tickets.map(t => t.stamp))) {
    add(`Their ticket had the ${stamp} stamp.`, t => t.stamp === stamp, true)
    add(`Their ticket didn’t have the ${stamp} stamp.`, t => t.stamp !== stamp, true)
  }
  return shuffle(notes)
}

function buildCase(notes, tickets, correct, pair) {
  // Two readers get a stamp that eliminates two passengers and a route
  // clue that eliminates the third. With three or more readers, at least
  // one wrong passenger has a unique stamp. Each clue rules out one rider.
  const stamp = notes.find(note => note.stamp && note.out.length === (pair ? 2 : 1))
  const clues = [stamp]
  for (const i of tickets.keys()) {
    if (i === correct || stamp.out.includes(i)) continue
    clues.push(notes.find(note => !note.stamp && note.out.length === 1 && note.out[0] === i))
  }
  return shuffle(clues)
}

export function trainDeal(room) {
  const [prompt] = take(room, 1)
  // Give each case its own cast and stops, including an eight-case game.
  const recent = room.recentTrains ??= { names:[], stops:[] }
  const stops = shuffle(stations.filter(stop => !recent.stops.includes(stop))).slice(0, 5)
  const names = new Set(room.players.map(p => p.name?.toLowerCase()))
  const choices = shuffle(passengers.filter(name => !names.has(name.toLowerCase()) && !recent.names.includes(name))).slice(0, 4)
  recent.names = [...recent.names, ...choices].slice(-28)
  recent.stops = [...recent.stops, ...stops].slice(-35)
  const guests = room.players.filter(p => p.token !== null)
  const active = shuffle(guests.filter(online))
  const pair = active.length <= 2
  const tickets = makeTickets(pair)
  const correct = randomInt(tickets.length)
  const notes = evidence(stops, tickets, correct)
  const clues = buildCase(notes, tickets, correct, pair)

  // Give each clue to a connected reader first. Larger groups can get
  // different witness accounts that rule out the same passengers.
  const readers = [...active, ...guests.filter(p => !online(p))]
  const accounts = clues.map(clue => [
    clue, ...notes.filter(n => n.out.join() === clue.out.join() && n !== clue),
  ])
  const files = {}
  for (const [i, reader] of readers.entries()) {
    const index = i % clues.length
    const variants = accounts[index]
    const copy = Math.floor(i / clues.length) % variants.length
    files[reader.id] = { index, text: variants[copy].text }
  }
  return { stage: 'inspect', prompt, choices, stops, tickets, correct, clues, files, notes }
}

export function trainSubmit(room, player, value) {
  const { card } = room
  check(Number.isInteger(value) && value >= 0 && value < card.tickets.length, 'Choose a passenger.')
  if (card.stage !== 'inspect') return
  const file = card.files[player.id]
  check(file && file.suspicion === undefined, 'You’ve already inspected a ticket.')
  const clue = card.clues[file.index]
  // Prefer a contradiction on the inspected ticket. One person's two
  // observations must still leave at least two riders for the group to weigh.
  const options = card.notes.filter(note => note.text !== file.text &&
    new Set([...clue.out, ...note.out]).size <= 2)
  const fresh = options.filter(note => note.out.some(i => !clue.out.includes(i)))
  const pool = fresh.length ? fresh : options
  const contradictions = pool.filter(note => note.out.includes(value))
  const candidates = contradictions.length ? contradictions : pool
  const seen = new Set(Object.values(card.files).flatMap(reader => [reader.text, reader.extra]))
  const extra = candidates.find(note => !seen.has(note.text)) ?? candidates[randomInt(candidates.length)]
  file.suspicion = value
  file.extra = extra.text
}

export function trainView(room, seat, reveal) {
  const { card } = room
  if (!card) return {}
  const { prompt, choices, stage, stops, tickets, files, correct } = card
  const file = files[seat.id]
  const covered = new Set(room.players.filter(online).map(p => files[p.id]?.index))
  const clues = card.clues.flatMap((note, index) => {
    if (reveal) return [note.text]
    if (file?.index === index) return [file.text]
    // If the last reader disconnects, everyone sees the missing evidence.
    return covered.has(index) ? [] : [note.text]
  })
  const train = { stops, tickets, clues }
  if (file?.suspicion !== undefined) {
    train.suspicion = file.suspicion
    train.extra = file.extra
  }
  const view = { prompt, choices, stage, train, team: room.team ?? { hits: 0, total: 0, perfect: 0 } }
  if (reveal) {
    const { from, to, stamp } = tickets[correct]
    view.correct = correct
    // One clue is enough to show why each of the others was ruled out.
    train.ruledOut = tickets.map((_, i) => card.clues.find(note => note.out.includes(i))?.text ?? null)
    view.fact = `${choices[correct]} rode from ${stops[from]} to ${stops[to]} with the ${stamp} stamp. Only this ticket fits every clue.`
  }
  return view
}

export function trainScore(room) {
  const ballots = room.players.filter(p => p.answer !== undefined)
  const right = ballots.filter(p => p.answer === room.card.correct).length
  const team = room.team ??= { hits: 0, total: 0, perfect: 0 }
  team.total++
  if (right > ballots.length / 2) team.hits++
  if (right && right === room.players.filter(p => online(p) || p.answer !== undefined).length) team.perfect++
}
