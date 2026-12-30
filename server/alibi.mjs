import { randomInt, shuffle, take } from './deal.mjs'
import { alibis, details } from './decks/alibi.mjs'
import { alibiResult, validInterview } from '../shared/alibi.mjs'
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
  const facts = shuffle(details).slice(0,6).map(({topic, question, answers}) => {
    const [original, ...decoys] = shuffle(answers)
    return { topic, question, original, decoys:decoys.slice(0,3) }
  })
  return { stage:'memorize', incident, place:alibis[randomInt(alibis.length)], suspects, facts }
}

export function openAlibi({card,players}) {
  const detectives = players.filter(p => !card.suspects.includes(p.id))
  const votes = card.facts.map((_,i) => detectives.filter(p => p.answer === i).length)
  const ranked = shuffle(card.facts.map((fact,i) => ({...fact, count:votes[i]})))
  card.facts = ranked.sort((a,b) => b.count-a.count).slice(0,3)
  // Separate option order makes calling out button numbers useless.
  card.hands = Object.fromEntries(card.suspects.map(id => [id,card.facts.map(f => shuffle([f.original,...f.decoys]))]))
  card.stage = 'interview'
  return card.suspects.every(id => players.some(p => p.id === id && p.token !== null))
}

export function submitAlibi({card}, player, value) {
  const suspect = card.suspects.includes(player.id)
  if (card.stage === 'memorize') {
    if (suspect) check(value === 'ready', 'Memorize your alibi first.')
    else check(Number.isInteger(value) && value >= 0 && value < 6, 'Choose one detail to test.')
  } else check(validInterview(value, suspect), 'Answer all three questions.')
  player.answer = value
}

export function scoreAlibi({card,players}) {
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
  const alibi = { suspects, place }
  if (reveal) Object.assign(alibi, card.result)
  else alibi.details = card.facts.map(({topic, question, original},i) => {
    const detail = { topic, question }
    if (suspect && stage === 'memorize') detail.remember = original
    if (suspect && stage === 'interview') detail.options = card.hands[seat.id][i]
    return detail
  })
  return { stage, prompt:incident, alibi, answer:seat.answer }
}
