import { shuffle, take } from './deal.mjs'
import { check } from './validation.mjs'
import { placePairs, linkClue, clueKey, linkGuess } from '../shared/links.mjs'

export function linkDeal(room) {
  const places = shuffle(take(room, 1)[0])
  const crew = shuffle(room.players.filter(p => p.token !== null))
  const targets = {}
  let pool = []
  for (const p of crew) {
    if (!pool.length) pool = shuffle(placePairs)
    targets[p.id] = pool.pop()
  }
  return { stage:'write', places, targets }
}

// Rotate the submitted clues through the other writers. When everyone
// plays, each clue has two readers (one in a two-player room). A player
// who missed the writing deadline can still decode on their phone.
export function shareLinks(room) {
  const { card, players } = room
  const writers = shuffle(players.filter(p => p.answer !== undefined && p.token !== null))
  card.entries = writers.map(p => ({ text:p.answer, id:p.id, pair:card.targets[p.id] }))
  card.hands = {}
  for (const player of players) {
    if (player.token === null) continue
    const pos = writers.indexOf(player)
    const indices = writers.map((_,i) => i)
    const others = pos < 0 ? shuffle(indices) :
      indices.slice(pos+1).concat(indices.slice(0,pos))
    card.hands[player.id] = shuffle(others.slice(0,2))
  }
  card.stage = 'vote'
  return Object.values(card.hands).some(hand => hand.length)
}

export function submitLink(room, player, value) {
  const { card } = room
  check(player.token !== null && Object.hasOwn(card.targets, player.id), 'Join the next round to play.')
  if (card.stage === 'write') {
    const { text, error } = linkClue(value, card.places)
    check(text, error)
    const key = clueKey(text)
    check(!room.players.some(p => p.token !== null && p.answer && clueKey(p.answer) === key),
      'Someone used that clue. Try another.')
    player.answer = text
  } else {
    check(linkGuess(value, card.hands[player.id]?.length), 'Pick two places for a clue.')
    player.answer = value
  }
}

export function scoreLinks({ card, players }) {
  const lines = card.entries.map(entry => ({ ...entry, solves:0, attempts:0 }))
  for (const player of players) {
    const hand = card.hands[player.id] ?? []
    const guessed = linkGuess(player.answer, hand.length)
    if (!guessed) continue
    hand.forEach((index,i) => {
      if (!guessed[i]) return
      const line = lines[index]
      line.attempts++
      if (guessed[i] === line.pair) {
        player.gain += 500
        line.solves++
      }
    })
  }
  for (const line of lines) {
    if (line.solves) players.find(p => p.id === line.id).gain += 500
  }
  card.lines = lines
}

export function linkView({card}, seat, reveal) {
  const { stage, places, entries } = card
  const links = { places }
  const view = { prompt:'', stage, links }
  if (seat.answer !== undefined) view.answer = seat.answer
  if (stage === 'write' && card.targets[seat.id]) links.pair = card.targets[seat.id]
  if (stage === 'vote') {
    const hand = card.hands[seat.id]
    if (hand) links.clues = hand.map(i => entries[i].text)
    if (reveal) links.lines = card.lines
    else if (!hand) links.board = entries.map(entry => entry.text)
  }
  return view
}
