import { games } from '../shared/games.mjs'
import { pictures } from '../shared/plot.mjs'
import { callbackActions } from './decks/callback.mjs'
import { shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'

const cast = pictures.filter(p => p.pack === 'animals').map(p => p.id)
const online = p => p.token !== null && !!(p.socket || p.connected)
const scene = (animal, {item, action}) => ({animal, item, action})

// Shuffle the return order without giving someone their own clue back,
// or repeating the last spoken scene straight away. At most six scenes.
function recallOrder(actors) {
  const size = actors.length / 2
  function match(order, left) {
    if (!left.length) return order
    const next = size + order.length
    for (const i of left) {
      if (next - i < 2 || actors[next] === actors[i]) continue
      const result = match([...order, i], left.filter(k => k !== i))
      if (result) return result
    }
  }
  return match([], shuffle(Array.from({length:size}, (_, i) => i)))
}

// On a rematch, people who have given fewer clues go first. Break ties
// in favor of anyone who spent the last game entirely in the audience.
function performerOrder(room) {
  const last = room.callbackActors ?? []
  const turns = id => room.callbackTurns?.[id] ?? 0
  const recent = id => id === last.at(-1) ? 2 : last.includes(id) ? 1 : 0
  return shuffle(room.players.map(p => p.id)).sort((a,b) =>
    turns(a) - turns(b) || recent(a) - recent(b))
}

// Keep a familiar prop out of a new scene when another equally fresh
// action is available. Unplayed actions still come first near deck end.
function drawAction(room, used, seen) {
  const draws = room.history?.callback?.draws
  const least = draws ? Math.min(...draws) : 0
  let pool = callbackActions.filter(({item}, i) => (draws?.[i] ?? 0) === least && !used.has(item))
  // When the deck runs low, split pairs of actions with the same prop
  // across games. Otherwise the final two cards can force a repeat.
  if (pool.length <= 2 * Math.max(...games.callback.lengths)) {
    const items = pool.map(a => a.item)
    const pairs = pool.filter(a => items.indexOf(a.item) !== items.lastIndexOf(a.item))
    if (pairs.length) pool = pairs
  }
  const fresh = pool.filter(a => !seen.has(a.item))
  const candidates = new Set(fresh.length ? fresh : pool)
  const [card] = take(room, 1, a => candidates.size ? candidates.has(a) : !used.has(a.item))
  used.add(card.item)
  return card
}

function plan(room) {
  const rounds = room.lengths?.callback ?? games.callback.rounds
  const size = rounds / 2
  const players = performerOrder(room)
  const actors = Array.from({length:rounds}, (_, i) => players[i % players.length])
  const past = room.callbackScenes ?? []
  const prior = new Set(past.map(s => s.animal))
  const animals = shuffle(cast).sort((a,b) => Number(prior.has(b)) - Number(prior.has(a)))
  // Use a throwaway history for planning. Commit each action only on its
  // first reveal so the host cannot read future answers from saved draws.
  // Some scenes share an object, so deal one at a time and never let the
  // same object into a game twice.
  const rehearsal = {...room}
  const seen = new Set(past.flatMap(s => s.items))
  for (const id of room.history?.callback?.recent ?? []) seen.add(callbackActions[id].item)
  const used = new Set()
  const cards = Array.from({length:size}, () => drawAction(rehearsal, used, seen))
  // A wrong answer with the right object would make a perfectly good clue
  // ambiguous, and so would two wrong answers that look alike.
  const decoys = shuffle(callbackActions.filter(a => !seen.has(a.item)))
    .filter(a => !used.has(a.item) && used.add(a.item))
  const scenes = cards.map(card => scene(animals.pop(), card))
  // Start with a regular scene. Later, give the same animal three jobs
  // so a clue about its appearance alone cannot solve the round.
  const later = shuffle(scenes.map((_,i) => i).slice(1))
  const challenge = [later[0]]
  if (size >= 5) challenge.push(later.find(i => Math.abs(i - later[0]) > 1))
  const distractors = scenes.map(({animal}, i) => Array.from({length:2}, () =>
    scene(challenge.includes(i) ? animal : animals.pop(), decoys.pop())))
  return {actors, scenes, distractors, returns:recallOrder(actors)}
}

export function callbackDeal(room) {
  const script = room.callback ??= plan(room)
  const {actors, scenes, distractors, returns} = script
  const index = room.round - 1
  const mime = index >= scenes.length
  const id = mime ? returns[index - scenes.length] : index
  const target = scenes[id]
  const others = mime ? shuffle(scenes.filter((_, i) => i !== id)).slice(0, 2) : distractors[id]
  const choices = shuffle([target, ...others])
  // Recheck the roster at the handoff. A disconnected performer keeps
  // the current card during a reload, never a future unstarted turn.
  const candidates = shuffle(room.players.filter(online).map(p => p.id))
  const available = mime ? candidates.filter(p => p !== actors[id]) : candidates
  const actor = available.includes(actors[index]) ? actors[index] :
    available.find(p => p !== actors[index - 1]) ?? available[0] ?? candidates[0]
  actors[index] = actor
  return { mime, actor, choices, correct:choices.indexOf(target), speaker:mime ? actors[id] : undefined }
}

export function callbackEligible({card}, player) {
  return player.token !== null && player.id !== card.actor && player.id !== card.standby
}

function canCover({card, players}, player) {
  return !card.standby && card.speaker !== player.id && !players.some(p => p.answer !== undefined || (p.id === card.actor && online(p)))
}

export function callbackSubmit(room, player, value) {
  const {card} = room
  check(callbackEligible(room, player), 'Leave the guessing to the other players.')
  if (value === 'cover') {
    // When the performer goes offline, any guesser may volunteer once.
    // The original actor already knows the answer and cannot vote on it.
    check(canCover(room, player), 'The clue is already in play.')
    card.standby = card.actor
    card.actor = player.id
    room.callback.actors[room.round - 1] = player.id
    return
  }
  check(Number.isInteger(value) && value >= 0 && value < card.choices.length, 'Choose one of the three pictures.')
  player.answer = value
}

export function callbackScore(room) {
  const {card, players} = room
  const target = card.choices[card.correct]
  // Only completed turns affect the next game. Dropping an unfinished
  // script never consumes its scenes or a future performer's turn.
  if (room.round === 1 || !room.callbackActors || !room.callbackTurns) {
    room.callbackActors = []
    room.callbackTurns = Object.fromEntries(players.map(p => [p.id, room.callbackTurns?.[p.id] ?? 0]))
  }
  room.callbackActors.push(card.actor)
  room.callbackTurns[card.actor]++
  if (!card.mime) {
    take(room, 1, a => a.action === target.action)
    const shown = {animal:target.animal, items:card.choices.map(c => c.item)}
    room.callbackScenes = [...(room.callbackScenes ?? []), shown].slice(-12)
  }
  card.votes = card.choices.map((_, i) => players.filter(p => p.answer === i).length)
  const majority = card.votes[card.correct] * 2 > card.votes.reduce((sum, n) => sum + n)
  for (const p of players) {
    if (p.answer === card.correct || (p.id === card.actor && majority)) p.gain = 500
  }
}

export function callbackView(room, seat, reveal) {
  const {actor, choices, mime, correct, votes} = room.card
  const callback = {actor, mime, choices:mime ? choices.map(({animal}) => ({animal})) : choices}
  if (reveal) {
    callback.result = {correct, votes, scene:choices[correct], speaker:room.card.speaker}
  } else if (seat.id === actor) {
    const target = choices[correct]
    callback.cue = {...target}
    if (mime) callback.cue.hint = callbackActions.find(a => a.action === target.action).hint
  } else if (room.players.includes(seat) && callbackEligible(room, seat) && canCover(room, seat)) {
    callback.cover = true
  }
  return {prompt:'', answer:seat.answer, callback}
}
