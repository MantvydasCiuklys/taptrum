import {directions, forms, inks, pressScore, validPrint} from '../shared/press.mjs'
import {shuffle} from './deal.mjs'
import {check} from './validation.mjs'

// Deal the 48 unique impressions into eight rows. The short opening
// rounds use only a prefix, so even an eight-round match never repeats.
function printRun() {
  const turns = shuffle(directions.map((_,i) => i))
  const rows = shuffle(turns.flatMap((_,offset) => {
    // Each group of four covers every shape and every direction. Rotate
    // the ink on each pass so the same pair gets all three colors.
    const pairs = shuffle(forms.map((_,shape) => `${shape}${turns[(shape+offset)%turns.length]}`))
    const colors = shuffle(inks.map((_,i) => i))
    return colors.map((_,pass) => pairs.map((pair,i) => pair + colors[(i+pass)%colors.length]))
  }))
  const tails = shuffle(rows.splice(8).flatMap(row => [row.slice(0,2),row.slice(2)]))
  return rows.map((row,i) => {
    // Slots 0 and 3 have the same ink. Put one last, then start the
    // extra pair with another ink and shape so both partners must act.
    const tail = shuffle(tails[i])
    if (tail[0][2] === row[0][2]) tail.reverse()
    const last = row[3][0] === tail[0][0] ? row[0] : row[3]
    return [...shuffle(row.filter(stamp => stamp !== last)),last,...tail].join('')
  })
}

export function pressDeal(room) {
  if (room.round === 1 || !room.pressRun) room.pressRun = printRun()
  const length = Math.min(6, room.round + 2)
  const row = room.pressRun[(room.round-1)%room.pressRun.length]
  return {pattern:row.slice(0,length*3)}
}

export function pressSubmit(room, player, value, points) {
  const {pattern} = room.card
  check(validPrint(pattern, value), 'Print a row of stamps that fits the pattern.')
  player.gain = pressScore(pattern, value, points)
}
