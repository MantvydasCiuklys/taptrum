import { randomInt, shuffle, take } from './deal.mjs'
import { takeCustom } from './custom.mjs'
import { takeGuestPrompt } from './guestCards.mjs'
import { promptKey } from '../shared/guestCards.mjs'
import { check } from './validation.mjs'

function builtin(room, word) {
  // The host may be a guesser. Commit history only at reveal, with a
  // single entry for the chosen word. Abandoning a draft leaves no trace.
  const draft = { ...room }
  room.card = take(draft, 1, word === undefined ? undefined : option => option === word)[0]
  room.pendingDraw = draft.history.draw
}

export function sketchDeal(room) {
  const guest = takeGuestPrompt(room, room.order?.[room.round - 1])
  if (guest) {
    if (!room.settings?.draw?.chooseWord) room.card = guest
    else {
      const options = take({ ...room }, 2, word => promptKey(word) !== promptKey(guest))
      room.card = { stage: 'chooseWord', options: shuffle([guest, ...options]), guest }
    }
    return
  }
  const pack = room.customPacks?.draw
  const previous = pack?.used.at(-1)
  const custom = room.family ? undefined : takeCustom(room)
  if (!room.settings?.draw?.chooseWord) {
    if (custom !== undefined) room.card = custom
    else builtin(room)
    return
  }
  let options
  if (custom !== undefined) {
    // takeCustom handles mixed turns and deck wrap. Release the tentative
    // pick so only the final choice consumes an entry from the pack.
    pack.used.pop()
    const unused = pack.cards.filter((card, i) => card !== custom && i !== previous && !pack.used.includes(i))
    options = shuffle([custom, ...shuffle(unused).slice(0, 2)])
  } else {
    options = [...new Set(take({ ...room }, 3))]
  }
  room.card = { stage: 'chooseWord', options, custom: custom !== undefined }
  if (options.length === 1) chooseSketch(room, 0)
}

export function chooseSketch(room, index = randomInt(room.card.options.length)) {
  const { options, custom } = room.card
  check(Number.isInteger(index) && index >= 0 && index < options.length, 'Pick one of your words.')
  const word = options[index]
  if (word === room.card.guest) room.card = word
  else if (custom) {
    const pack = room.customPacks.draw
    pack.used.push(pack.cards.indexOf(word))
    room.card = word
  } else builtin(room, word)
  room.extensions = 0
}
