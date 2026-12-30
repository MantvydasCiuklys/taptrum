import { randomInt, shuffle, take } from './deal.mjs'
import { filmTitles } from './double-bill.mjs'
import { tournamentCrews } from './tournament.mjs'
import { pictures as posters } from '../shared/plot.mjs'
import { clueKey } from './guessing.mjs'
import { check, cleanText } from './validation.mjs'

// "The Last Lighthouse" would only ask the crew to read the poster's name.
export function namesPoster(title, id) {
  const { label } = posters.find(picture => picture.id === id)
  const words = text => text.split(/[^\p{L}\p{N}]+/u).filter(word => word.length > 2).map(clueKey)
  const used = words(title)
  return words(label).some(word => used.includes(word))
}

function splitCrews(room) {
  const ids = shuffle(room.players.map(player => player.id))
  const split = Math.floor((ids.length + randomInt(2)) / 2)
  const sides = tournamentCrews(room) ?? [ids.slice(0, split), ids.slice(split)]
  return sides.map(members => ({
    members, rotation: [...members], score: 0,
  }))
}

export function emptyCrew({ billTeams, players }) {
  return billTeams?.some(team => !players.some(p => p.token !== null && team.members.includes(p.id)))
}

function nextDirector({ rotation }, players) {
  // Only move the selected director to the back. A returning player
  // keeps their place even if their phone was asleep for a whole round.
  const seats = rotation.map(id => players.find(p => p.id === id))
  const eligible = seats.filter(p => p.token !== null)
  const director = eligible.find(p => p.socket || p.connected) ?? eligible[0]
  rotation.splice(rotation.indexOf(director.id), 1)
  rotation.push(director.id)
  return director.id
}

export function billDeal(room) {
  if (room.round === 1) room.billTeams = splitCrews(room)
  const pictures = take(room, 6).map(picture => picture.id)
  // Choose targets independently of deal order, which the host saves.
  const targets = shuffle(pictures.map((_, index) => index))
  const crews = room.billTeams.map((team, index) => {
    const director = nextDirector(team, room.players)
    const target = targets[index]
    const ideas = shuffle(filmTitles[pictures[target]]).slice(0, 2)
    return { director, target, ideas }
  })
  return { stage: 'write', pictures, crews }
}

export function billView({ card, billTeams }, seat, reveal) {
  const writing = card.stage === 'write'
  const crews = card.crews.map((crew, index) => {
    const { members, score } = billTeams[index]
    const { director, title, ideas, target, home, away, gain } = crew
    const mine = director === seat.id
    const view = { members, director, score, ready: title !== undefined }
    if (mine || reveal) view.target = target
    if (mine && writing) view.ideas = ideas
    if ((!writing || mine) && title !== undefined) view.title = title
    if (reveal) Object.assign(view, { home, away, gain })
    return view
  })
  const bill = { pictures: card.pictures, crews }
  // Even the reveal shows only group tallies and this phone's ballot.
  if (Array.isArray(seat.answer)) bill.ballot = seat.answer
  return { prompt: '', stage: card.stage, bill }
}

export function billMove(room, player, action) {
  check(room.game === 'bill' && room.phase === 'play' && room.round === action.round &&
    room.endAt > Date.now(), 'This round has ended.')
  check(room.players.includes(player) && player.token !== null, 'Join a crew to play.')
  check(player.answer === undefined, 'Your choice is already locked in.')
  const { stage, crews, pictures } = room.card
  const mine = crews.find(crew => crew.director === player.id)
  if (action.type === 'title') {
    check(stage === 'write' && mine, 'Only the directors can submit titles before voting.')
    const title = cleanText(action.text, 48)
    check(/[^\p{Cf}\p{Mn}\s]/u.test(title), 'Enter a title of up to 48 characters.')
    check(!namesPoster(title, pictures[mine.target]), 'That names your poster. Hint at it instead.')
    mine.title = title
    player.answer = true
    return
  }

  check(stage === 'vote' && action.type === 'matchPosters', 'Wait for both titles.')
  const { picks } = action
  check(Array.isArray(picks) && picks.length === 2 && picks[0] !== picks[1] &&
    crews.every((crew, i) => {
      if (crew === mine) return picks[i] === -1
      return Number.isInteger(picks[i]) && picks[i] >= 0 && picks[i] < pictures.length && picks[i] !== mine?.target
    }), mine ? 'Choose a different poster for the other title.' : 'Choose a different poster for each title.')
  player.answer = [...picks]
}

export function openBillVote({ card }) {
  for (const crew of card.crews) {
    crew.title ??= crew.ideas[0]
    delete crew.ideas
  }
  card.stage = 'vote'
}

const matched = ([hits, count]) => count > 0 && hits * 2 >= count

export function billScore({ card, billTeams, players }) {
  card.crews.forEach((crew, index) => {
    const team = billTeams[index]
    const members = players.filter(p => team.members.includes(p.id))
    // Keep ballots cast before disconnecting. A director's -1 is an
    // abstention on their own film, never part of its denominator.
    const tally = side => {
      const votes = members.map(p => p.answer?.[side]).filter(pick => pick >= 0)
      const hits = votes.filter(pick => pick === card.crews[side].target).length
      return [hits, votes.length]
    }
    crew.home = tally(index)
    crew.away = tally(1 - index)
    crew.gain = (matched(crew.home) ? 2 : 0) + (matched(crew.away) ? 1 : 0)
    team.score += crew.gain
    for (const player of members) player.gain = crew.gain
  })
}
