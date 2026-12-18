import { games } from './games.mjs'

export const paceOptions = [
  { label: 'Quick', value: .75 },
  { label: 'Standard', value: 1 },
  { label: 'Relaxed', value: 1.5 },
  { label: 'Double time', value: 2 },
]

export function secondsFor(game, pace = 1, stage, entries = 0) {
  let base = games[game].seconds
  if (stage === 'vote' || stage === 'predict') base = game === 'train' ? 60 : 25
  if ((game === 'bill' || game === 'link') && stage === 'vote') base = 30
  if ((game === 'museum' || game === 'photo') && stage === 'vote') base = 40
  if (game === 'dub' && stage === 'vote') return Math.max(25, Math.round((entries * 5 + 12) * Math.max(1, pace)))
  if (stage === 'judge') base = 20
  if (stage === 'revise') base = 60
  if (stage === 'caption') base = 30
  if (stage === 'retry') base = game === 'sky' ? 40 : 25
  if (stage === 'dispute') base = 35
  if (game === 'parcel' && stage === 'accuse') base = 60
  return Math.round(base * pace)
}
