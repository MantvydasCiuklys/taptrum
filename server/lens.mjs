import { belongings } from '../shared/shelf.mjs'
import { shuffle, take } from './deal.mjs'
import { lenses } from './lenses.mjs'
import { check } from './validation.mjs'

const objects = new Set(belongings.map(item => item.id))
export const lensColumns = room => room.settings?.lens?.columns ?? 4

// Flat discs and boxes can share an outline. Use a silhouette only for
// objects whose shape stays recognizable without color or surface detail.
const silhouettes = new Set([
  'backpack','suitcase','umbrella','binoculars','shades','camera','watch','flashlight','boots','tent',
  'tennis','guitar','skate','trumpet','cone','dumbbell','pin','headphones','mug','scissors','lamp',
  'alarm','radio','kettle','plant','key','fan','crown','robot','duck','rocket','balloon','magnet',
  'trophy','anchor','ship','banana','fries','carrot','bike','scooter','plane','helicopter','kite',
  'violin','sax','bow','gamepad','puzzle','chair','broom','basket','toothbrush','phone','bulb',
  'hammer','teddy','pinata','hourglass','telescope','microscope','snowman','saucer','pineapple',
  'pretzel','cherries','motorbike','firetruck','tractor','rickshaw','sled','satellite','banjo',
  'iceskate','boomerang','microphone','joystick','wrench','ladder','teapot','bathtub','padlock',
  'bell','amphora','medal','scroll','pear','eggplant','broccoli','lollipop',
])
const objectIndex = new Map(belongings.map(({ id }, i) => [id, i]))

// These pairs work in color but have almost the same outside contour.
const similarOutlines = {
  phone:['accordion'], fries:['alarm'], camera:['football','eightball','binoculars'],
  binoculars:['camera'], padlock:['moneybag'], bell:['moneybag'],
}

function closeUp({ id: item }, draws, variation) {
  const { centers, decoys } = lenses[item]
  // The same saved play counts that prevent repeat objects also rotate
  // their detail anchors when a returning group gets through the deck.
  const index = objectIndex.get(item)
  const center = centers[(index + draws[index]) % centers.length]
  const blocked = variation === 'shadow' ? similarOutlines[item] ?? [] : []
  const others = [...new Set(decoys)].filter(id => id !== item && objects.has(id) && !blocked.includes(id))
  const choices = shuffle(others).slice(0, 3)
  if (choices.length < 3) {
    const rest = [...objects].filter(id => id !== item && !choices.includes(id) && !blocked.includes(id))
    choices.push(...shuffle(rest).slice(0, 3 - choices.length))
  }
  return { item, center, choices: shuffle([item, ...choices]), removed: [], ...(variation ? { variation } : {}) }
}

export function lensDeal(room) {
  const cards = take(room, lensColumns(room) ** 2)
  const count = Math.round(cards.length / 5)
  const shadows = new Set(shuffle(cards.filter(c => silhouettes.has(c.id))).slice(0, count))
  const turns = new Set(shuffle(cards.filter(c => !shadows.has(c))).slice(0, count))
  const tiles = cards.map(card => closeUp(card, room.history.lens.draws,
    shadows.has(card) ? 'shadow' : turns.has(card) ? 'turn' : undefined))
  return { lens: { tiles } }
}

export function lensView(room, seat) {
  const { lens } = room.card
  if (seat !== room.host) return lens
  return { ...lens, tiles: lens.tiles.map(tile => ({ ...tile, choices: [] })) }
}

export function uncover(room, player, { round, slot, pick, misses }) {
  check(room.game === 'lens' && room.phase === 'play' && round === room.round, 'That board has closed.')
  check(room.players.includes(player) && player.token !== null, 'Join as a player to make a guess.')
  const { tiles } = room.card.lens
  check(Number.isInteger(slot) && slot >= 0 && slot < tiles.length, 'Choose a picture.')
  const tile = tiles[slot]
  // Two phones may have the same close-up open. Only a change to this
  // picture invalidates the pick. A stale guess never costs another star.
  check(tile.stars === undefined, 'That picture is already open. Choose another one.')
  check(misses === tile.removed.length, 'Someone just tried this picture. Take another look.')
  check(Number.isInteger(pick) && pick >= 0 && pick < tile.choices.length &&
    !tile.removed.includes(pick), 'Choose one of the remaining objects.')

  const correct = tile.choices[pick] === tile.item
  const updated = { ...tile }
  if (correct) {
    updated.stars = 3 - misses
    updated.by = player.id
  } else {
    updated.removed = [...tile.removed, pick]
    if (updated.removed.length === 3) updated.stars = 0
  }
  const next = tiles.slice()
  next[slot] = updated
  room.card.lens = { tiles: next, last: slot }
  return { correct }
}
