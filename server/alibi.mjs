import { randomInt, shuffle, take } from './deal.mjs'
import { alibis, details } from './decks/alibi.mjs'
import { alibiResult, validInterview, validQuestions } from '../shared/alibi.mjs'
import { check } from './validation.mjs'

// Balance both the number of turns and the number of times a pair has
// worked together. A returning phone can still get a turn later.
function nextPair(room) {
  const playing = room.players.filter(p => p.token !== null && (p.connected || p.socket))
  if (room.round === 1) room.partners = []
  const past = room.partners.flat()
  const turns = id => past.filter(other => other === id).length
  const pairs = playing.flatMap((p,i) => playing.slice(i+1).map(q => [p.id,q.id]))
  function cost(pair) {
    const [a,b] = pair.map(turns)
    const repeats = room.partners.filter(prev => prev.every(id => pair.includes(id))).length
    return (a+b)*100 + Math.max(a,b)*10 + repeats
  }
  const pair = shuffle(pairs).sort((a,b) => cost(a)-cost(b))[0]
  room.partners.push(pair)
  return pair
}

export function alibiDeal(room) {
  const [incident] = take(room, 1)
  const suspects = nextPair(room)
  // Avoid the last three case files, and never repeat the same answer
  // the next time a topic turns up in this room.
  const recent = room.recentAlibis ??= {topics:[], answers:{}, places:[]}
  const choices = details.filter(d => !recent.topics.includes(d.topic))
  const facts = shuffle(choices).slice(0,6).map(({topic, question, answers}) => {
    const [original, ...decoys] = shuffle(answers.filter(a => a !== recent.answers[topic]))
    recent.answers[topic] = original
    return { topic, question, original, decoys:decoys.slice(0,3) }
  })
  const places = alibis.filter(place => !recent.places.includes(place))
  const place = places[randomInt(places.length)]
  recent.topics = [...recent.topics.slice(-12), ...facts.map(f => f.topic)]
  recent.places = [...recent.places.slice(-11), place]
  const solo = room.players.filter(p => p.token !== null).length === 3
  return { stage:'memorize', incident, place, suspects, solo, facts }
}

// A connection drop keeps the seat reserved. Only an explicit departure
// without a sealed statement makes the detectives’ predictions impossible.
function missingSuspect({card,players}) {
  return card.suspects.find(id => !players.some(p => p.id === id &&
    (p.token !== null || (card.stage === 'interview' && p.answer !== undefined))))
}

export const alibiStranded = room => missingSuspect(room) !== undefined

export function openAlibi({card,players}) {
  if (missingSuspect({card,players})) return false
  const detectives = players.filter(p => !card.suspects.includes(p.id))
  const votes = card.facts.map((_,i) => detectives.filter(p => card.solo ? p.answer?.includes(String(i)) : p.answer === i).length)
  const ranked = shuffle(card.facts.map((fact,i) => ({...fact, count:votes[i]})))
  card.facts = ranked.sort((a,b) => b.count-a.count).slice(0,3)
  // Separate option order makes calling out button numbers useless.
  card.hands = Object.fromEntries(card.suspects.map(id => [id,card.facts.map(f => shuffle([f.original,...f.decoys]))]))
  card.stage = 'interview'
  return true
}

export function submitAlibi({card}, player, value) {
  const suspect = card.suspects.includes(player.id)
  if (card.stage === 'memorize') {
    if (suspect) check(value === 'ready', 'Memorize your alibi first.')
    else if (card.solo) check(validQuestions(value), 'Choose three different details.')
    else check(Number.isInteger(value) && value >= 0 && value < 6, 'Choose one detail to test.')
  } else check(validInterview(value, suspect), 'Answer all three questions.')
  player.answer = value
}

export function scoreAlibi({card,players}) {
  const interrupted = missingSuspect({card,players})
  if (interrupted) {
    card.result = { interrupted, complete:false, report:[], detectives:0 }
    return
  }
  const statements = {}
  const predictions = {}
  for (const player of players) {
    const { id, answer } = player
    if (answer === undefined) continue
    const picks = [...answer].map(Number)
    if (card.suspects.includes(id)) statements[id] = picks.map((slot,i)=>card.hands[id][i][slot])
    else predictions[id] = picks
  }
  const { points, ...result } = alibiResult(card.facts,card.suspects,statements,predictions)
  card.result = result
  for (const p of players) p.gain = points[p.id] ?? 0
}

export function alibiView({card}, seat, reveal) {
  const { suspects, stage, incident, place } = card
  const suspect = suspects.includes(seat.id)
  const alibi = { suspects, place, solo:card.solo }
  if (reveal) Object.assign(alibi, card.result)
  else alibi.details = card.facts.map(({topic, question, original},i) => {
    const detail = { topic, question }
    if (suspect && stage === 'memorize' && seat.answer === undefined) detail.remember = original
    if (stage === 'interview' && !card.solo) detail.selections = card.facts[i].count
    if (suspect && stage === 'interview') detail.options = card.hands[seat.id][i]
    return detail
  })
  return { stage, prompt:incident, alibi, answer:seat.answer }
}
