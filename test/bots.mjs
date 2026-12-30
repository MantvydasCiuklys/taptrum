import { packShot } from '../shared/bank.mjs'
import { brainClue } from '../shared/brain.mjs'
import { moodPin } from '../shared/mood.mjs'
import { roomState } from '../server/rooms.mjs'

// One sensible player per game. Each bot reads the server's own card and
// returns the moves it would make now: an answer, or a full action.
const answer = (value, more = {}) => ({ type: 'answer', value, ...more })
const other = (ids, id) => ids.find(candidate => candidate !== id)
const vote = (card, player) => answer(card.entries.findIndex(entry => entry.author !== player.id))
const strokes = [{ color: '#17191e', size: 6, points: [[10, 10], [200, 200]] }]
const stage = moves => (room, player, seat) => {
  const move = moves[room.card.stage]?.(room, player, seat)
  return move ? [move].flat() : []
}

// The smallest file that passes for a canvas export.
const photo = 'data:image/jpeg;base64,' + Buffer.from([
  0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, 0, 16, 0, 16, 1, 1, 0x11, 0,
  0xff, 0xda, 0, 8, 1, 1, 0, 0, 63, 0, 1, 2, 3, 0xff, 0xd9,
]).toString('base64')

function perform(room, player) {
  const { performer, marks } = room.performance
  const referee = roomState(room, player).referee
  return performer === player.id ? [{ type: 'perform', turnIndex: marks.length + 1, solved: true, guesser: room.players.find(p => p.id !== performer && p.id !== referee && p.token !== null).id }] : []
}

function untangle({ card: { mosaic: { tiles } } }) {
  const from = tiles.findIndex((tile, i) => tile !== i)
  return from < 0 ? [] : [{ type: 'swap', slots: [from, tiles[from]], pieces: [tiles[from], tiles[tiles[from]]] }]
}

function singAlong({ card, players }, player) {
  if (!card.mic) return player === players[0] ? [{ type: 'song', op: 'take', index: 0, revision: card.revision }] : []
  return card.mic.id === player.id ? [] : [{ type: 'song', op: 'know', revision: card.revision }]
}

// Trade seats once if that puts a pair where its side wants it.
function trade({ card: { seats, goals, offers, swaps } }, player) {
  const act = (op, extra) => [{ type: 'table', op, ...extra }]
  const incoming = offers.find(offer => offer.to === player.id)
  if (incoming) return act('accept', { id: incoming.id })
  if (offers.length) return []
  const met = order => goals.filter(({ pair, together }) => {
    const gap = Math.abs(order.indexOf(pair[0]) - order.indexOf(pair[1]))
    return (gap === 1 || gap === order.length - 1) === together
  }).length
  const better = swaps.length ? undefined : seats.find(id => id !== player.id &&
    met(seats.map(seat => seat === id ? player.id : seat === player.id ? id : seat)) > met(seats))
  return better ? act('offer', { to: better }) : act('stay')
}

function chronological({ card }) {
  const order = card.map((_, i) => i).sort((a, b) => card[a].year - card[b].year)
  return [answer(order.join(''))]
}

export const bots = {
  frame: stage({
    sketch: () => ({ type: 'sketch', strokes }),
    write: ({ frame }, player, seat) => frame.jobs[player.id].map(artist => answer(`Bluff ${seat} for ${artist}`)),
    vote: ({ card }) => answer(card.correct),
  }),
  echo: stage({ write: (room, player, seat) => answer('zz' + seat), solve: ({ card }) => answer(card.word) }),
  brain: stage({
    write: ({ card: { target } }) => {
      const [first, second] = ['shell', 'ocean', 'wave', 'beach', 'sand', 'boat']
        .filter(text => brainClue(text, target.word, target.aliases).text)
      return answer(first, { second })
    },
    solve: ({ card }) => answer(card.target.word),
  }),
  alibi: stage({
    memorize: ({ card }, player, seat) => answer(card.suspects.includes(player.id) ? 'ready' : card.solo ? '012' : seat % 6),
    interview: ({ card }, player) => answer(card.suspects.includes(player.id) ?
      card.facts.map(({ original }, i) => card.hands[player.id][i].indexOf(original)).join('') : '111'),
  }),
  auction: ({ card }) => [answer(card.price ? 0 : 1)],
  potato: ({ card }) => [answer(card.correct)],
  receipt: stage({
    write: ({ card }, player, seat) => answer(seat ? 100 + seat : Math.round(card.sale.price / card.unit)),
    vote: ({ card }) => answer(card.correct),
  }),
  story: stage({
    compose: ({ card }, player) => answer(card.words.some(w => w.id === player.id) ? 'and' : card.targets[player.id]),
    vote: ({ card }, player) => {
      const { choices, author } = card.hands[player.id]
      return answer(choices.indexOf(card.targets[author]))
    },
  }),
  wake: (room, player) => [answer(roomState(room, player).wake.hand[0])],
  callback: ({ card }) => [answer(card.correct)],
  link: stage({
    write: (room, player, seat) => answer('zz' + seat),
    vote: ({ card }, player) => answer(card.hands[player.id].map(() => '01').join(',')),
  }),
  bid: (room, player, seat) => [answer(['10,0,0', '0,10,0', '0,0,10', '4,3,3'][seat % 4])],
  beacon: ({ card }, player) => card.owners.flatMap((id, slot) =>
    id === player.id && !card.angles[slot] ? [{ type: 'aim', slot, angle: card.solution[slot], previous: 0 }] : []),
  bags: ({ card }, player) => card.seats[player.id].matches.filter(slot => !card.tags[slot])
    .slice(0, card.quota).map(slot => ({ type: 'tagBag', slot, take: true })),
  parcel: ({ card }, player, seat) => [answer(card.stage === 'accuse' ? other(card.crew, player.id) : seat % 3)],
  bank: (room, player, seat) => [answer(packShot(seat * 5 - 20, 60))],
  lift: ({ card }, player, seat) => [answer(seat % card.floors.length)],
  picture: ({ card }) => [answer(card.target)],
  mood: () => [answer(moodPin(50, 50))],
  quiz: ({ card }) => [answer(card.correct)],
  imposter: stage({
    vote: ({ card }, player) => answer(player.id === card.imposter ? other(card.speakers, player.id) : card.imposter),
    steal: ({ card }) => answer(card.word),
  }),
  draw: ({ card, drawer }, player) => drawer === player.id ? [] : [answer(card)],
  identity: ({ card }, player) => [answer(card.identities[player.id].name)],
  likely: ({ players }) => [answer(players[0].id)],
  estimate: ({ card }) => [answer(card.answer)],
  dilemma: () => [answer(0)],
  timeline: chronological,
  readroom: stage({ raise: () => answer(1), predict: ({ card }) => answer(card.correct) }),
  punchline: stage({ write: (room, player, seat) => answer('joke ' + seat), vote: ({ card }, player) => vote(card, player) }),
  whosaid: stage({
    write: (room, player, seat) => answer('fact ' + seat, seat % 2 ? { second: 'extra ' + seat } : {}), vote: room => answer(room.facts[room.round - 1].author),
  }),
  mime: perform,
  describe: perform,
  flip: (room, player) => {
    if (room.performance.performer !== player.id || room.card.stage === 'countdown') return []
    return room.card.stage === 'ready' ? [{ type: 'flipReady' }] : perform(room, player)
  },
  sync: () => [answer('same')],
  relay: stage({ sketch: () => ({ type: 'relay', strokes }), caption: (room, player, seat) => answer('caption ' + seat) }),
  signal: ({ card }, player) => card.calls.filter(call => call.to === player.id)
    .map(call => answer(call.choices.indexOf(call.symbol))),
  interval: ({ card }) => [answer(card.targetMs)],
  recall: ({ card }) => [answer(card.pattern)],
  market: ({ card }) => [answer(card.target ?? card.correct ?? 0)],
  circuit: ({ card }) => [answer(card.example)],
  edit: stage({
    edit: () => ({ type: 'answer', value: 0, replacement: 'something else entirely' }),
    dispute: ({ card }) => answer(card.swapped),
  }),
  mix: ({ card }) => Date.now() < card.unlockAt ? [] : [answer(card.missing)],
  spotlight: () => [{ type: 'answer', value: 0, prediction: 1 }],
  atlas: ({ card }) => [answer(card.coordinates.map(degrees => +degrees.toFixed(2)).join(','))],
  jobs: stage({ pitch: () => answer('ready'), vote: ({ card }) => answer(card.correct) }),
  press: ({ card }) => [answer(card.pattern)],
  train: ({ card }, player, seat) => [answer(card.stage === 'vote' ? card.correct : seat % card.tickets.length)],
  table: trade,
  vault: stage({
    guess: ({ card }) => answer(card.correct),
    back: ({ card }) => ({ type: 'answer', value: Object.keys(card.guesses)[0], bank: true }),
  }),
  mosaic: untangle,
  museum: stage({ write: (room, player, seat) => answer('label ' + seat), vote: ({ card }) => answer(card.correct) }),
  spotted: (room, player) => player.spotted.card.map((prompt, slot) => ({ type: 'spot', op: 'mark', slot, prompt })),
  setlist: singAlong,
  plot: ({ order, round }, player) => [{ type: 'story', ...(order[round - 1] === player.id ? {} : { index: 0 }) }],
  buzzer: ({ card }) => card.state === 'open' ? [{ type: 'buzz', op: 'buzz', number: card.number }] : [],
  shelf: stage({ vote: ({ card }, player) => answer(card.questions[player.id].correct) }),
  tales: stage({ tell: () => [{ type: 'taleLie', value: 1 }, answer(1)], vote: () => answer(1) }),
  lens: ({ card: { lens } }) => {
    const slot = lens.tiles.findIndex(tile => tile.stars === undefined)
    const { choices, item, removed } = lens.tiles[slot] ?? {}
    return slot < 0 ? [] : [{ type: 'uncover', slot, pick: choices.indexOf(item), misses: removed.length }]
  },
  bill: stage({
    write: (room, player, seat) => ({ type: 'title', text: 'Film ' + seat }),
    vote: ({ card: { crews } }, player) => {
      const mine = crews.find(crew => crew.director === player.id)
      return { type: 'matchPosters', picks: crews.map(crew => crew === mine ? -1 : crew.target) }
    },
  }),
  rank: () => [answer('0123')],
  sky: ({ card }, player) => [answer(card.stage === 'retry' ? card.seats[player.id].order : '012')],
  cross: stage({
    pick: ({ card: { cross } }) => ({ type: 'cross', op: 'pick', slot: cross.board.indexOf(-1) }),
    judge: () => ({ type: 'cross', op: 'accept' }),
  }),
  poll: () => [answer('0123')],
  taxi: () => [answer(0)],
  photo: stage({ write: () => answer(photo), vote: ({ card }, player) => vote(card, player) }),
  soundbooth: stage({
    write: () => answer(Buffer.alloc(4_000, 255).toString('base64')),
    vote: ({ card }, player) => vote(card, player),
  }),
  dub: stage({
    write: (room, player, seat) => ({ type: 'answer', value: 'line ' + seat, effect: 1 }),
    vote: ({ card }, player) => vote(card, player),
  }),
  intro: ({ card }) => Date.now() < card.start ? [] : [answer(card.correct ?? 0)],
  shop: () => [answer(0)],
}

// The host referees Buzz In. Everywhere else the phones run the round.
export const referee = {
  buzzer: ({ card }) => {
    const first = card.entries.find(entry => !entry.result)
    if (card.state === 'ready') return [{ op: 'open' }]
    if (card.state === 'closed') return []
    return first ? [{ op: 'correct', id: first.id }] : []
  },
}
