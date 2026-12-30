import { errands } from './decks/errands.mjs'
import { shuffle } from './deal.mjs'
import { check } from './validation.mjs'

// A side game uses the player's seat, not their current round. Nothing
// here changes a timer, answer, main-game score, team or tournament win.
const active = room => !!room.errands?.enabled && !room.sharedPhone
const belongs = (room,player) => room.players.includes(player) && player.token !== null

export function toggleErrands(room,enabled) {
  check(!room.sharedPhone && typeof enabled === 'boolean', 'Use separate phones for Secret Errands.')
  const deck = room.errands ??= { draws:[], serial:0 }
  deck.enabled = enabled
}

function draw(room,player) {
  const deck = room.errands
  if (!deck.draws.length) {
    // At a wrap skip every still-secret task, including ones held by
    // players taking a one-game break or swapping their own card.
    const held = new Set([...room.players,...(room.waiting ?? [])].map(p=>p.errand?.index))
    const recent = new Set(deck.recent ?? [])
    const ids = errands.map((_,i)=>i).filter(i=>!held.has(i))
    deck.draws = [...shuffle(ids.filter(i=>recent.has(i))),...shuffle(ids.filter(i=>!recent.has(i)))]
  }
  const index = deck.draws.pop()
  const key = crypto.randomUUID()
  player.errand = { index, key }
  deck.recent = [...(deck.recent ?? []).slice(-11),index]
}

export function changeErrand(room,player,action) {
  check(active(room), 'Secret Errands is off for this room.')
  check(belongs(room,player) && !player.resting, 'Join on a phone to play Secret Errands.')
  if (action.type === 'dealErrand' && !player.errand && action.request === 'draw') {
    draw(room,player)
    return
  }
  check(player.errand && player.errand.key === action.key, 'That errand has changed.')
  if (action.type === 'completeErrand') {
    const {index} = player.errand
    player.finishedErrands = (player.finishedErrands ?? 0) + 1
    player.errandLog = [{index,number:++room.errands.serial},...(player.errandLog ?? []).slice(0,2)]
    delete player.errand
  } else if (action.request === 'swap') draw(room,player)
  else if (action.request === 'leave') delete player.errand
  else check(false, 'Choose an errand action.')
}

export function errandView(room,player) {
  if (!active(room)) return
  const mine = belongs(room,player) && player.errand
  const players = room.players.filter(p=>p.token !== null && p.finishedErrands)
  const scores = players.map(p=>({id:p.id,total:p.finishedErrands})).sort((a,b)=>b.total-a.total)
  const recent = players.flatMap(p=>p.errandLog.map(e=>({id:p.id,number:e.number,index:e.index})))
    .sort((a,b)=>b.number-a.number).slice(0,3).map(({id,number,index})=>({id,number,text:errands[index].text}))
  return {scores,recent,...(mine ? {mine:{key:mine.key,...errands[mine.index]}} : {})}
}
