import { games } from './games.mjs'

export const paceOptions = [
  { label: 'Quick', value: .75 },
  { label: 'Standard', value: 1 },
  { label: 'Relaxed', value: 1.5 },
  { label: 'Double time', value: 2 },
]

// These games give every player a turn in front of the group. A big group
// shares seven minutes of turns, so nobody waits too long for theirs.
const turnGames = new Set(['flip', 'mime', 'describe', 'tales', 'jobs', 'edit'])
const sharedSeconds = 7 * 60

function turnSeconds(game, turns) {
  const { seconds } = games[game]
  if (!turnGames.has(game) || !turns) return seconds
  return Math.min(seconds, Math.floor(sharedSeconds / turns / 5) * 5)
}

// Two or three people get through one turn each in a few minutes, so they
// take two unless the host says otherwise.
export const turnOptions = [1, 2, 3]
export const usualTurns = players => players <= 3 ? 2 : 1

// With three or four people, the last fact would give its writer away.
// Each person may add a second one, so there's more to guess.
export const factsEach = players => players <= 4 ? 2 : 1

// Ballots of written or drawn entries need time to read every one.
const ballotSeconds = { punchline: 25, museum: 40, photo: 40 }

export function sizesBallot(game) {
  return game === 'dub' || game === 'soundbooth' || Object.hasOwn(ballotSeconds, game)
}

// How long results stay up when rounds advance by themselves. A big group
// has more names to read, and written or drawn entries take longer still.
const longReviews = new Set(['punchline', 'museum', 'photo', 'frame', 'dub', 'link', 'parcel', 'intro', 'mix',
  'brain', 'receipt', 'story', 'soundbooth', 'alibi'])

export function reviewSeconds(game, players) {
  return 12 + Math.ceil(players / 2) + (longReviews.has(game) ? 6 : 0)
}

export function secondsFor(game, pace = 1, stage, entries = 0, turns = 0) {
  let base = turnSeconds(game, turns)
  if (game === 'draw' && stage === 'chooseWord') base = 12
  if (game === 'dilemma' && stage === 'debate') base = 30
  if (game === 'punchline' && stage === 'playoff') base = 15
  if (stage === 'vote' || stage === 'predict') base = game === 'train' ? 60 : 25
  if ((game === 'bill' || game === 'link') && stage === 'vote') base = 30
  if (stage === 'vote' && Object.hasOwn(ballotSeconds, game)) base = Math.max(ballotSeconds[game], 16 + entries * 4)
  if (game === 'soundbooth' && stage === 'vote') return Math.round((entries * 4 + 20) * Math.max(1, pace))
  if (game === 'dub' && stage === 'vote') return Math.max(25, Math.round((entries * 5 + 12) * Math.max(1, pace)))
  if (game === 'whosaid' && stage === 'write' && entries === 2) base = 90
  if (stage === 'judge') base = 20
  if (stage === 'steal') base = game === 'flip' ? 10 : 25
  if (stage === 'solve') base = game === 'brain' ? 25 : 40
  if (stage === 'revise') base = 60
  if (stage === 'interview') base = 35
  if (stage === 'caption') base = 30
  if (stage === 'retry') base = game === 'sky' ? 40 : 25
  if (stage === 'dispute') base = 35
  if (game === 'parcel' && stage === 'accuse') base = 60
  // Quick and Relaxed land on a whole five seconds, so a timer reads 35s, not 34s.
  return Number.isInteger(pace) ? base * pace : Math.round(base * pace / 5) * 5
}
export const extensionMs = 30_000
