import { shuffle } from './deal.mjs'
import { customScenes } from './custom.mjs'
import { check, cleanText } from './validation.mjs'
import { packSketch, unpackSketch } from './strokes.mjs'

export function beginRelayLeg(room) {
  if (room.round === 1) {
    const order = shuffle(room.players.map(p => p.id))
    const chains = customScenes(room, order.length).map(text => [{ text }])
    room.relay = { order, chains, index: 0, step: 0 }
  }
  return { stage: room.round % 2 ? 'sketch' : 'caption' }
}

function assignment({ relay, round }, seat) {
  // Keep the original rotation through disconnects. Every leg moves each
  // chain one place forward, including when a previous contribution is absent.
  const { order, chains } = relay
  const offset = (round - 1) % order.length
  return chains[(order.indexOf(seat.id) + order.length - offset) % order.length]
}

export function contribute(room, seat, action) {
  check(room.game === 'relay' && seat !== room.host, 'Only relay players can submit a contribution.')
  check(room.phase === 'play' && room.endAt > Date.now() && action.round === room.round, 'This leg has ended.')
  check(seat.answer === undefined, 'You’ve already submitted this leg.')
  const chain = assignment(room, seat)
  if (room.card.stage === 'sketch') {
    check(action.type === 'relay', 'Send your sketch first.')
    const picture = packSketch(action.strokes)
    check(picture, 'Send a sketch with up to 200 strokes and 2,000 points.')
    // A skipped submission leaves no entry. Keep the leg privately so
    // each artist's final collection stays in the order they drew it.
    chain.push({ id: seat.id, picture, leg: room.round })
  } else {
    check(action.type === 'answer' && action.stage === 'caption', 'The stage changed. Add a caption.')
    const text = cleanText(action.value, 80)
    check(/[^\p{Cf}\p{Mn}\s]/u.test(text), 'Write a caption of up to 80 characters.')
    // A caption's public leg lets its author match a private prediction
    // when the gallery reaches it, even if an earlier step was skipped.
    chain.push({ id: seat.id, text, leg: room.round })
  }
  seat.answer = true
}

export function showChain(room, { index, step = 0 }) {
  check(room.game === 'relay' && room.phase === 'reveal', 'The gallery isn’t open.')
  const relay = room.relay
  check(Number.isInteger(index) && index >= 0 && index < relay.chains.length, 'Choose a chain in the gallery.')
  check(Number.isInteger(step), 'Choose a step in the chain.')
  relay.index = index
  relay.step = Math.max(0, Math.min(step, relay.chains[index].length - 1))
}

function canPrint(relay, chain) {
  // The first item is the prompt. Every later contributor, including
  // caption writers, must approve the full story before it can be saved.
  return chain.some(item => item.picture) &&
    chain.slice(1).every(item => relay.allowPosters?.[item.id] === true)
}

export function selectPrint(room, seat, index) {
  const { relay } = room
  check(room.game === 'relay' && room.phase === 'final', 'Finish the gallery first.')
  check(seat === room.host || (seat.token !== null && relay.order.includes(seat.id)), 'Join the relay first.')
  check(Number.isInteger(index) && index >= 0 && index < relay.chains.length &&
    canPrint(relay, relay.chains[index]), 'Choose a story available to save.')
  relay.printSelections ??= {}
  relay.printSelections[seat.id] = index
}

function publicEntry(item) {
  return item.picture ? { id: item.id, strokes: unpackSketch(item.picture) } : item
}

function printView(relay, seat) {
  // Check consent again on every view. A contributor can withdraw at
  // any time, including after a different phone selected their story.
  const printable = relay.chains.flatMap((chain, index) => canPrint(relay, chain) ? [index] : [])
  const choice = relay.printSelections?.[seat.id]
  const index = printable.includes(choice) ? choice : printable[0]
  const view = { printable, posterOK: index !== undefined }
  if (index !== undefined) {
    view.chainIndex = index
    view.chain = relay.chains[index].slice(1).map(publicEntry)
  }
  if (relay.order.includes(seat.id)) {
    view.mySketches = relay.chains.flat()
      .filter(item => item.id === seat.id && item.picture)
      .sort((a, b) => (a.leg ?? 0) - (b.leg ?? 0))
      .map(item => unpackSketch(item.picture))
  }
  return view
}

export function relayView(room, seat) {
  const { card, relay } = room
  const view = { prompt: '' }
  if (!relay) return view
  if (room.phase === 'reveal' || room.phase === 'final') {
    view.chainCount = relay.chains.length
    if (relay.order.includes(seat.id)) view.allowPosters = relay.allowPosters?.[seat.id] === true
    if (room.phase === 'final') return { ...view, ...printView(relay, seat) }
    const selected = relay.chains[relay.index]
    const visible = seat === room.host ? selected : selected.slice(0, relay.step + 1)
    view.chainLength = selected.length
    view.chainIndex = relay.index
    view.chainStep = relay.step
    view.chain = visible.map(publicEntry)
    view.posterOK = canPrint(relay, selected)
    return view
  }
  view.stage = card.stage
  // Once a contribution is locked, subsequent progress updates only need
  // readiness flags, not another copy of a potentially large drawing.
  if (seat === room.host) return view
  const chain = assignment(room, seat)
  // If a leg timed out, reuse the latest matching contribution. When no
  // drawing exists, a writer can improvise from the last text instead.
  if (card.stage === 'sketch') {
    if (seat.answer === undefined) view.prompt = chain.findLast(entry => entry.text).text
  } else {
    const sketch = chain.findLast(entry => entry.picture)
    if (sketch && sketch.id !== seat.id) view.guessArtist = true
    if (seat.answer !== undefined) return view
    view.picture = sketch ? unpackSketch(sketch.picture) : []
    if (!sketch) view.prompt = chain.findLast(entry => entry.text).text
  }
  return view
}
