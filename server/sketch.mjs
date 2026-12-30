import { randomInt, shuffle, take } from './deal.mjs'
import { takeCustom } from './custom.mjs'
import { takeGuestPrompt } from './guestCards.mjs'
import { promptKey } from '../shared/guestCards.mjs'
import { sketchTips } from '../shared/sketchTips.mjs'
import { check } from './validation.mjs'

function builtin(room, word) {
  // The host may be a guesser. Commit history only at reveal, with a
  // single entry for the chosen word. Abandoning a draft leaves no trace.
  const draft = { ...room }
  room.card = take(draft, 1, word === undefined ? undefined : option => option === word)[0]
  room.pendingDraw = draft.history.draw
}

// Keep the last few menus in this room only. Skipped options stay fresh
// in replay history and come back once the rest of a pack has had a turn.
function suggest(room, count, guest) {
  const draft = { ...room }
  const options = take(draft, count, guest ? word => promptKey(word) !== promptKey(guest) : undefined)
  const ids = draft.history.draw.recent.slice(-options.length)
  room.sketchOffers = [...(room.sketchOffers ?? []), ...ids].slice(-15)
  return options
}

export function sketchDeal(room) {
  const guest = takeGuestPrompt(room, room.order?.[room.round - 1])
  if (guest) {
    if (!room.settings?.draw?.chooseWord) room.card = guest
    else {
      const options = suggest(room, 2, guest)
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
    const unused = shuffle(pack.cards.map((_, i) => i).filter(i => i !== previous && !pack.used.includes(i)))
    const offered = new Set(pack.offers)
    const fresh = unused.filter(i => !offered.has(i))
    const ids = [...fresh, ...unused.filter(i => offered.has(i))].slice(0, 3)
    // A one-card pack still needs to start on the next artist's turn.
    if (!ids.length) ids.push(pack.cards.indexOf(custom))
    pack.offers = [...(pack.offers ?? []), ...ids].slice(-15)
    options = shuffle(ids.map(i => pack.cards[i]))
  } else {
    options = suggest(room, 3)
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

export function suggestTechnique(room, player, { round, index }) {
  check(room.game === 'draw' && room.phase === 'play' && typeof room.card === 'string' &&
    room.round === round && room.endAt > Date.now(), 'That sketch has ended.')
  check(room.players.includes(player) && player.token !== null && player.id !== room.drawer && player.answer === true,
    'Solve the word before helping the artist.')
  check(Number.isInteger(index) && index >= 0 && index < sketchTips.length, 'Choose a drawing tip.')
  const tips = room.sketchTips ??= {}
  check(!Object.hasOwn(tips, player.id), 'Your tip is already in.')
  tips[player.id] = index
}

export function sketchAdvice(room, seat) {
  if (room.phase !== 'play' || !room.sketchTips) return {}
  if (seat.id !== room.drawer) {
    const sent = room.sketchTips[seat.id]
    return sent === undefined ? {} : { sentTip: sent }
  }
  // Only the artist gets the leading suggestion. Break ties with the most
  // recent tip, without exposing who proposed it or listing past choices.
  const counts = sketchTips.map(() => 0)
  let index = 0
  for (const tip of Object.values(room.sketchTips)) {
    if (++counts[tip] >= counts[index]) index = tip
  }
  return { artistTip: { index, count: counts[index] } }
}
