import {directions, forms, inks, pressScore, validPrint} from '../shared/press.mjs'
import {randomInt} from './deal.mjs'
import {check} from './validation.mjs'

const options = forms.flatMap((_, shape) =>
  directions.flatMap((_, turn) => inks.map((_, ink) => `${shape}${turn}${ink}`)))

export function pressDeal(room) {
  const strip = []
  const length = Math.min(6, room.round + 2)
  while (strip.length < length) {
    // Each person has a fresh choice to make after every impression.
    const previous = strip.at(-1)
    const available = options.filter(s => !strip.includes(s) &&
      (!previous || (s[0] !== previous[0] && s.slice(1) !== previous.slice(1))))
    strip.push(available[randomInt(available.length)])
  }
  return {pattern:strip.join('')}
}

export function pressSubmit(room, player, value, points) {
  const {pattern} = room.card
  check(validPrint(pattern, value), 'Print a row of stamps that fits the pattern.')
  player.gain = pressScore(pattern, value, points)
}
