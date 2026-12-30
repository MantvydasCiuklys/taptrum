import { belongings } from '../shared/shelf.mjs'
import { shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'

const kinds = ['locate', 'name', 'neighbor', 'missing']
const spaces = Array.from({ length: 9 }, (_, i) => i)
const neighbors = spaces.flatMap(anchor => {
  const pairs = []
  if (anchor >= 3) pairs.push({ anchor, target: anchor - 3, direction: 'above' })
  if (anchor < 6) pairs.push({ anchor, target: anchor + 3, direction: 'below' })
  if (anchor % 3 !== 0) pairs.push({ anchor, target: anchor - 1, direction: 'to the left of' })
  if (anchor % 3 !== 2) pairs.push({ anchor, target: anchor + 1, direction: 'to the right of' })
  return pairs
})

function multipleChoice(question, answer, pool) {
  const others = pool.filter(id => id !== answer && id !== question.item)
  const choices = shuffle([answer, ...shuffle(others).slice(0, 3)])
  return { ...question, choices, correct: choices.indexOf(answer) }
}

export function shelfDeal(room) {
  room.team ??= { hits: 0, total: 0, perfect: 0 }
  if (room.round === 1) room.shelfKinds = shuffle(kinds)
  // Keep positions independent of the order recorded in the host's history.
  const items = shuffle(take(room, 9).map(item => item.id))
  const missing = shuffle(belongings.filter(item => !items.includes(item.id)))
  const decoys = shuffle(items)

  // Three disjoint pairs provide three distinct neighbor targets and
  // three anchor spaces to name. The three remaining items are located
  // by number. Even a full room gets twelve different answer targets.
  const free = new Set(spaces)
  const pairs = []
  for (const pair of shuffle(neighbors)) {
    if (!free.has(pair.anchor) || !free.has(pair.target)) continue
    free.delete(pair.anchor)
    free.delete(pair.target)
    pairs.push(pair)
    if (pairs.length === 3) break
  }
  const locate = shuffle([...free])
  const name = shuffle(pairs.map(pair => pair.anchor))
  const questions = {}
  const players = room.players.filter(p => p.token !== null)
  players.forEach(({ id }, i) => {
    const kind = room.shelfKinds[(i + room.round - 1) % kinds.length]
    if (kind === 'locate') {
      const slot = locate.pop()
      questions[id] = { kind, item: items[slot], correct: slot }
    } else if (kind === 'name') {
      const slot = name.pop()
      questions[id] = multipleChoice({ kind, space: slot + 1 }, items[slot], items)
    } else if (kind === 'neighbor') {
      const { anchor, target, direction } = pairs.pop()
      questions[id] = multipleChoice({ kind, item: items[anchor], direction }, items[target], items)
    } else {
      questions[id] = multipleChoice({ kind }, missing.pop().id, decoys.splice(0, 3))
    }
  })
  return { stage: 'study', items, questions }
}

export function shelfView(room, seat, reveal) {
  const { card, team } = room
  const shelf = {}
  const view = { prompt: '', stage: card.stage, shelf, team }
  if (card.stage === 'study' || reveal) shelf.items = card.items
  const mine = card.questions[seat.id]
  if (mine && card.stage === 'vote') {
    const { correct, ...question } = mine
    shelf.question = question
    if (reveal) question.correct = correct
    if (seat.answer !== undefined) view.answer = seat.answer
  }
  if (reveal) {
    const team = answering(room).map(({ id, answer }) => {
      const { kind, item, choices, correct } = card.questions[id]
      const picked = answer === undefined ? undefined : kind === 'locate' ? answer + 1 : choices[answer]
      return { id, item: kind === 'locate' ? item : choices[correct], right: answer === correct, picked }
    })
    Object.assign(shelf, { hits: card.hits, count: card.count, team })
  }
  return view
}

export function shelfSubmit(room, player, value) {
  const question = room.card.questions[player.id]
  check(room.card.stage === 'vote' && question, 'Wait for your question.')
  const count = question.choices?.length ?? room.card.items.length
  check(Number.isInteger(value) && value >= 0 && value < count, 'Choose one of the available answers.')
}

// Count a submitted answer even if that phone has since disconnected.
const answering = room => room.players.filter(p => room.card.questions[p.id] && (p.socket || p.connected || p.answer !== undefined))

export function shelfScore(room) {
  const { card, team } = room
  const players = answering(room)
  card.count = players.length
  card.hits = players.filter(p => p.answer === card.questions[p.id].correct).length
  team.total += card.count
  team.hits += card.hits
  if (card.count > 0 && card.hits === card.count) team.perfect++
}
