import { shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'
import { bare, circuits, storyEntry, storyResult } from '../shared/story.mjs'

export function storyDeal(room) {
  const order = shuffle(room.players.filter(p => p.token !== null && (p.connected || p.socket)).map(p=>p.id))
  // Spend a separate card for the starter. Its index can never be used
  // to work out anyone’s private word. Protect all draws across rematches.
  const [starter, ...secrets] = take(room, order.length+1)
  const targets = Object.fromEntries(order.map((id,i)=>[id,secrets[i].target]))
  return { stage:'compose', hook:starter.hook, order, targets, step:0, writer:order[0], words:[] }
}

export function submitStoryWord({card}, player, value) {
  if (card.stage === 'compose') {
    check(card.writer === player.id, 'Wait for your turn to add a word.')
    const word = storyEntry(value)
    check(word, 'Type just one word. You can end it with punctuation.')
    player.answer = word
  } else {
    const hand = card.hands[player.id]
    // The slot after the words means the writer never used their secret.
    check(hand && Number.isInteger(value) && value>=0 && value<=hand.choices.length, 'Choose one of the words or None.')
    player.answer = value
  }
}

function assignments({card,players}) {
  const readers = players.filter(p => p.token !== null && (p.connected || p.socket)).map(p=>p.id)
  const authors = shuffle(readers.filter(id => card.words.some(w=>w.id===id)))
  const hands = {}
  for (const id of readers) {
    // Writers form a cycle, so even the last author gets an independent
    // reader. A player who missed every turn can still guess.
    const index = authors.indexOf(id)
    const author = index<0 ? shuffle(authors)[0] : authors[(index+1)%authors.length]
    if (!author || author===id) continue
    const choices = [...new Set(card.words.filter(w=>w.id===author).map(w=>bare(w.text)))]
    hands[id] = { author, choices:shuffle(choices) }
  }
  return hands
}

export function nextWriter(room) {
  const { card, players } = room
  const writer = players.find(p => p.id === card.writer)
  if (writer?.answer) card.words.push({ id:writer.id, text:writer.answer })
  while (++card.step < card.order.length * circuits) {
    const next = card.order[card.step%card.order.length]
    if (!players.some(p => p.id===next && p.token!==null && (p.connected || p.socket))) continue
    card.writer = next
    return true
  }
  delete card.writer
  card.stage = 'vote'
  card.hands = assignments(room)
  return Object.keys(card.hands).length>0
}

export function canWrite({card}, player) {
  return player.token!==null && (card.stage==='compose' ? player.id===card.writer : Object.hasOwn(card.hands,player.id))
}

export function scoreStory({card,players}) {
  const votes = Object.fromEntries(players.filter(p=>p.answer!==undefined).map(p=>[p.id,p.answer]))
  const { gains, report } = storyResult(card.words, card.targets, card.hands, votes)
  card.report = report
  for (const p of players) p.gain = gains[p.id] ?? 0
}

export function storyView({card}, seat, reveal) {
  const { stage, hook, words, writer, order, step } = card
  const story = { words, writer, order, step }
  if (reveal) story.report = card.report
  else if (stage==='compose') {
    if (card.targets[seat.id]) story.target = card.targets[seat.id]
  } else story.hand = card.hands[seat.id]
  return { prompt:hook, stage, story, answer:seat.answer }
}
