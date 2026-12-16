import { take } from './deal.mjs'
import { check } from './validation.mjs'

export function setlistDeal(room) {
  room.setlist ??= { total: 0, voices: [] }
  const cues = take(room, 2).map(card => card.prompt)
  return { cues, revision: 0, passed: [], tracks: [] }
}

// Expiry frees the mic without changing the prompts or revision. A brief
// disconnect preserves the song, while explicitly leaving releases it.
function activeMic(room, now) {
  const { mic } = room.card
  if (room.phase === 'play' && room.endAt > now && mic?.until > now &&
      room.players.some(p => p.id === mic.id && p.token !== null)) return mic
}

export function setlistView(room, seat) {
  const { cues, revision, passed, tracks } = room.card
  const { total, voices } = room.setlist
  return {
    cues, revision, tracks, total, voices,
    passed: passed.includes(seat.id),
    mic: activeMic(room, Date.now()),
  }
}

export function songMove(room, player, { round, revision, op, index }) {
  const now = Date.now()
  check(room.game === 'setlist' && room.phase === 'play' && room.round === round &&
    room.endAt > now, 'This round has ended.')
  check(room.players.includes(player) && player.token !== null, 'Join as a player to take part.')
  check(op === 'take' || op === 'pass' || op === 'know', 'Choose a song action.')
  const { card, setlist } = room
  const mic = activeMic(room, now)
  check(revision === card.revision, mic ? 'Someone took the mic first.' : 'That song is over. Try the next one.')

  if (op === 'take') {
    check(index === 0 || index === 1, 'Choose a cue.')
    check(!mic, 'Someone else has the mic.')
    card.mic = { id: player.id, index, until: now + 15_000 }
  } else {
    check(mic, 'Time’s up for that song. Take the mic to try again.')
    if (op === 'pass') {
      check(player.id === mic.id, 'Only the person with the mic can pass.')
      check(!card.passed.includes(player.id), 'You’ve used your pass this round.')
      card.passed.push(player.id)
    } else {
      check(player.id !== mic.id, 'Another player needs to recognize your song.')
      card.tracks = [...card.tracks, { cue: card.cues[mic.index], lead: mic.id, listener: player.id }]
      setlist.total++
      if (!setlist.voices.includes(mic.id)) setlist.voices = [...setlist.voices, mic.id]
    }
    const [next] = take(room, 1)
    card.cues = card.cues.map((cue, i) => i === mic.index ? next.prompt : cue)
    delete card.mic
  }
  card.revision++
}
