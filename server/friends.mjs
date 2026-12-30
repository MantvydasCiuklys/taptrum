import { friendCardsEach, friendGames, socialKey } from '../shared/custom.mjs'
import { cleanCard, controller, dealCustom } from './custom.mjs'
import { randomInt } from './deal.mjs'
import { check } from './validation.mjs'

// Guests can slip their own cards into the next game from the lobby. Nobody
// sees them before they are played, and nobody is told who wrote one.
export function takesFriendCards(room) {
  return !room.family && friendGames.includes(room.game) && room.customPacks?.[room.game]?.mode !== 'only'
}
const cardsFor = room => room.friendCards?.[room.game] ?? []

export function addFriendCard(room, player, text) {
  check(room.phase === 'lobby' && room.players.includes(player), 'Add cards from the lobby.')
  check(takesFriendCards(room), 'This game isn’t taking extra cards.')
  const cards = cardsFor(room)
  check(cards.filter(card => card.by === player.id).length < friendCardsEach, 'You can add up to ' + friendCardsEach + ' cards for each game.')
  const card = cleanCard(room.game, text)
  const key = socialKey(room.game, card)
  check(!cards.some(other => socialKey(room.game, other.text) === key), 'Someone already added that one.')
  room.friendCards = { ...room.friendCards, [room.game]: [...cards, { by: player.id, text: card }] }
}

export function removeFriendCards(room, seat, player, text) {
  check(room.phase === 'lobby', 'Change cards in the lobby.')
  const all = text === undefined
  check(!all || controller(room, seat), 'Only the host can remove everyone’s cards.')
  const rest = all ? [] : cardsFor(room).filter(card => card.by !== player.id || card.text !== text)
  room.friendCards = { ...room.friendCards, [room.game]: rest }
}

export function dropAuthor(room, id) {
  for (const game in room.friendCards) room.friendCards[game] = room.friendCards[game].filter(card => card.by !== id)
}

// Every other round goes to a friend's card, or every round from here on if
// that is what it takes to play them all. Each one appears once.
export function dealFriendCard(room, rounds) {
  room.fromFriend = false
  if (!takesFriendCards(room)) return
  const cards = cardsFor(room)
  if (!cards.length || (room.round % 2 && cards.length < rounds - room.round + 1)) return
  // Let everybody hear one of theirs before anyone hears a second.
  const most = Math.max(...cards.map(card => cards.filter(other => other.by === card.by).length))
  const next = cards.filter(card => cards.filter(other => other.by === card.by).length === most)
  const card = next[randomInt(next.length)]
  room.friendCards = { ...room.friendCards, [room.game]: cards.filter(other => other !== card) }
  room.fromFriend = true
  return dealCustom(room, card.text)
}

export function friendView(room, player) {
  if (room.family) return {}
  if (room.phase !== 'lobby') return room.fromFriend && friendGames.includes(room.game) && ['play', 'reveal'].includes(room.phase) ? { fromFriend: true } : {}
  const cards = cardsFor(room)
  const held = !takesFriendCards(room)
  if (held && !cards.length) return {}
  return { friendCards: { count: cards.length, mine: cards.filter(card => card.by === player.id).map(card => card.text), ...(held ? { held } : {}) } }
}
