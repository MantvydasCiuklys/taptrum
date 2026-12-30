import type {Credentials,Room,Reservation} from './protocol'
import {restore,store} from './preferences'

// Retain the same private receipt until a join succeeds or expires. A retry
// after a lost response can then recover only this tab's own pending seat.
const pendingKey='taptrum-pending-join'
type JoinAttempt={code:string;name:string;id:string;until:number}
let pending:JoinAttempt|undefined
export function joinAttempt(code:string,name:string){
  if(!pending){
    try{pending=JSON.parse(sessionStorage.getItem(pendingKey)??'null')}catch{}
  }
  name=name.trim()
  if(!pending||pending.code!==code||pending.name!==name||!(pending.until>Date.now())){
    const id=Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('')
    pending={code,name,id,until:Date.now()+90_000}
    try{sessionStorage.setItem(pendingKey,JSON.stringify(pending))}catch{}
  }
  return pending.id
}
export function finishJoin(){
  pending=undefined
  try{sessionStorage.removeItem(pendingKey)}catch{}
}

const key='taptrum-seat'
type Seat = Credentials & {player?:string; updated?:number;owner?:string}

// A tab owns its own seat, so opening the join link in a second tab doesn't
// take control of the TV. Only player credentials can be recovered by QR.
function valid(seat?:Seat):seat is Seat {
  return !!seat && /^[A-Z]{4}$/.test(seat.code) && /^[a-f0-9]{48}$/.test(seat.token)
}

function initial():Seat|undefined {
  try {
    const seat=JSON.parse(sessionStorage.getItem(key)??'null')
    return valid(seat)?seat:undefined
  } catch {return undefined}
}
let current=initial()

export function currentSeat(){return current}

export function forgetPlayer(token:string){
  try {
    for(const role of ['last-player','last-host'])
      if(restore<Seat|null>(role,null)?.token===token)localStorage.removeItem('taptrum-'+role)
  } catch {}
}

// Closing the tab loses its seat, even though the room stays open for a
// while. Remember the host's too, so the home page can offer the way back.
export function rememberHost(){
  if(!current||Date.now()-(current.updated??0)<60_000)return
  current={...current,updated:Date.now()}
  store('last-host',current)
}

export function recentSeats(){
  return ['last-host','last-player'].map(role=>restore<Seat|undefined>(role,undefined)).filter(valid)
    .filter(seat=>Date.now()-(seat.updated??0)<3*60*60_000)
}

// Same-origin tabs can scan the same invite. A newer successful handoff
// owns the next resume, even if the old tab wakes after a network loss.
export function seatMoved(){
  if(!current?.owner)return false
  const last=restore<Seat|undefined>('last-player',undefined)
  return !!last?.owner&&last.token===current.token&&last.owner!==current.owner
}

export function forgetSeat(){
  const moved=seatMoved()
  const previous=current
  current=undefined
  try {
    sessionStorage.removeItem(key)
    if(previous&&!moved)forgetPlayer(previous.token)
  } catch { /* Joining works even if the browser blocks storage. */ }
}

export function saveSeat(seat:Credentials){
  const owner=current?.token===seat.token&&current.owner||Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-')
  current={...seat,owner}
  try {sessionStorage.setItem(key,JSON.stringify(current))} catch { /* Keep it in memory. */ }
}

export function rememberPlayer(room:Room|Reservation){
  if(room.me==='host'||(room.phase!=='waiting'&&room.hosting)||!current||current.code!==room.code)return
  const player=room.phase==='waiting'?room.guest.name:room.players.find(p=>p.id===room.me)?.name
  if(!player)return
  if(current.player===player&&Date.now()-(current.updated??0)<60_000)return
  // Handing a room over may turn an old host into a player while the
  // device is asleep. Offer a return to this seat only in its current role.
  if(!current.player&&restore<Seat|undefined>('last-host',undefined)?.token===current.token)forgetPlayer(current.token)
  current={...current,player,updated:Date.now()}
  store('last-player',current)
}

export function previousPlayer(code:string){
  const seat=restore<Seat|undefined>('last-player',undefined)
  if(!valid(seat)||!seat.player||seat.code!==code||Date.now()-(seat.updated??0)>3*60*60_000)return
  return seat
}
