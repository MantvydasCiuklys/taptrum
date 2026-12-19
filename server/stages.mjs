import { shuffle } from './deal.mjs'
import { publishEdit } from './edit.mjs'
import { openTaleVote } from './tales.mjs'
import { callbackEligible } from './callback.mjs'
import { shareLinks } from './links.mjs'
import { openBillVote } from './bill.mjs'
import { dubBallot } from './dub.mjs'
import { openPhotos } from './photo.mjs'
import { openRevision, rankEligible } from './rank.mjs'

export const extensionMs = 30_000

export function isOpeningStage(room) {
  return ['clues', 'raise', 'write','edit','pitch','inspect','guess','study','tell','rank'].includes(room.card?.stage)
}

// Keep only what the second stage needs. In particular, discard individual
// hands completely before taking predictions and shuffle text before showing it.
export function openBallot(room) {
  const { card, players } = room
  const writers = players.filter(p => p.answer !== undefined)
  let hasOptions = true
  if (room.game === 'bill') openBillVote(room)
  else if (room.game === 'link') hasOptions = shareLinks(room)
  else if (room.game === 'photo') hasOptions = openPhotos(room)
  else if (card.stage === 'rank') hasOptions = openRevision(room)
  else if (card.stage === 'edit') publishEdit(room)
  else if (card.stage === 'tell') hasOptions = openTaleVote(room)
  else if (card.stage === 'guess') {
    card.guesses = Object.fromEntries(writers.map(p => [p.id, p.answer]))
    card.stage = 'back'
    hasOptions = writers.length > 0
  }
  else if (card.stage === 'raise') {
    card.respondents = writers.length
    card.stage = 'predict'
    // A lone response is identifiable. With two, each person can work
    // out the other's answer. Don't even store a total for small groups.
    hasOptions = writers.length >= 3
    if (hasOptions) card.correct = writers.reduce((sum, p) => sum + p.answer, 0)
  } else {
    if (card.stage === 'write') {
      const labels = writers.map(p => ({ author: p.id, text: p.answer }))
      if (room.game === 'museum') {
        // The two house labels keep the ballot playable even if everyone
        // missed the writing stage. Neither one is credited to a guest.
        labels.push({ author: '', text: card.use }, { author: '', text: card.fake })
      }
      const entries = shuffle(labels)
      if (room.game === 'dub') dubBallot(card, entries)
      if (room.game === 'museum') card.correct = entries.findIndex(entry => entry.text === card.use)
      if (room.game === 'whosaid') room.facts = entries
      else card.entries = entries
      hasOptions = entries.length > 0
    }
    card.stage = 'vote'
  }
  for (const p of players) p.answer = undefined
  room.extensions = 0
  return hasOptions
}

export function eligible(room, player) {
  if (room.game === 'callback') return callbackEligible(room, player)
  if (room.game === 'link') {
    return player.token !== null && (room.card.stage === 'write' || !!room.card.hands[player.id]?.length)
  }
  if (room.game === 'wake') return player.token !== null && Object.hasOwn(room.regatta, player.id)
  if (room.game === 'imposter') return player.token !== null && room.card.speakers.includes(player.id)
  if (room.game === 'parcel') return player.token !== null && room.card.crew.includes(player.id)
  if (room.game === 'cross') {
    const { cross, stage } = room.card
    return player.token !== null && player.id === (stage === 'pick' ? cross.speaker : cross.judge)
  }
  if (room.game === 'sky' || room.game === 'shop' || room.game === 'bags') return player.token !== null && Object.hasOwn(room.card.seats, player.id)
  if (room.game === 'table') return player.token !== null && room.card.seats.includes(player.id)
  if (room.game === 'rank') return rankEligible(room, player)
  if (room.game === 'bill') {
    return player.token !== null && (room.card.stage === 'vote' || room.card.crews.some(crew => crew.director === player.id))
  }
  if (room.game === 'tales') return player.token !== null && (player.id === room.card.speaker) === (room.card.stage === 'tell')
  if (room.game === 'picture') return player.token !== null && player.id !== room.card.guide
  if (room.game === 'shelf') return room.card.stage === 'vote' && Object.hasOwn(room.card.questions, player.id)
  if (room.game === 'jobs') return (player.id === room.card.featured) === (room.card.stage === 'pitch')
  if (room.game === 'edit') return (player.id === room.card.editor) === (room.card.stage === 'edit')
  if (player.id === room.drawer) return false
  if (room.game === 'signal') return room.card.calls.some(call => call.to === player.id)
  // With just one submission, its author has no legal choice to make.
  if (['punchline', 'photo', 'dub'].includes(room.game) && room.card.entries?.length === 1) {
    return player.id !== room.card.entries[0].author
  }
  return true
}
