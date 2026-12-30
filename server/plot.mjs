import { randomInt, take } from './deal.mjs'
import { check } from './validation.mjs'
import { nextTurnIndex } from './pacing.mjs'
import { chapterCue, creditLines } from './plotCues.mjs'

export function plotDeal(room) {
  if (room.round === 1) {
    const pictures = ['places', 'animals'].map(pack =>
      take(room, 1, picture => picture.pack === pack)[0].id)
    room.chapters = [{ id: room.order[0], pictures }]
  }
  const options = take(room, 3).map(picture => picture.id)
  return { options, ballots: {} }
}

export function plotView(room, seat) {
  const { chapters, card } = room
  if (card.credits) return { chapters, credits: card.credits, ending: card.ending, options: [], votes: card.votes }
  const current = chapters.at(-1)
  const mine = room.phase === 'play' && seat.token !== null && current.id === seat.id && room.order[room.round - 1] === seat.id
  const plot = { chapters, options: mine ? [] : card.options, votes: Object.keys(card.ballots).length }
  const next = room.order[nextTurnIndex(room)]
  if (next) plot.next = next
  if (mine) plot.cue = chapterCue(current.pictures, !next)
  if (Object.hasOwn(card.ballots, seat.id)) plot.vote = card.ballots[seat.id]
  return plot
}

// Keep ballots off player.answer so a vote change never exposes a
// listener's choice or triggers automatic completion of the chapter.
export function storyMove(room, player, { round, index }) {
  check(room.game === 'plot' && room.phase === 'play' && round === room.round &&
    room.pausedAt == null && room.endAt > Date.now(), 'That chapter has ended.')
  check(room.players.includes(player) && player.token !== null, 'Join as a player to take part.')
  const narrator = room.order[round - 1] === player.id
  if (index === undefined) {
    check(narrator, 'Only the narrator can finish this chapter.')
    return true
  }
  check(!narrator, 'The listeners choose the next picture.')
  check(Number.isInteger(index) && index >= 0 && index < room.card.options.length, 'Choose a picture.')
  room.card.ballots[player.id] = index
  return false
}

export function finishChapter(room) {
  const { options, ballots } = room.card
  const votes = Object.values(ballots)
  const counts = options.map(() => 0)
  for (const index of votes) counts[index]++
  // With no votes all pictures tie, so the same random draw works.
  const most = Math.max(...counts)
  const tied = options.filter((_, i) => counts[i] === most)
  const picture = tied[randomInt(tied.length)]
  // Match the preview even if the next storyteller's phone went offline.
  // Keep their turn in the queue so they can rejoin before the story ends.
  const upcoming = nextTurnIndex(room)
  if (upcoming > room.round) room.order.splice(room.round, 0, ...room.order.splice(upcoming, 1))
  const next = room.order[room.round]
  if (next) room.chapters = [...room.chapters, { id: next, pictures: [picture] }]
  else room.card = { credits: picture, ending: creditLines[randomInt(creditLines.length)], votes: votes.length }
}
