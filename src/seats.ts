import type {Credentials,Room,Reservation} from './protocol'
import {restore,store} from './preferences'

const key='taptrum-seat'
type Seat = Credentials & {player?:string; updated?:number}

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

export function enterLink(code:string){
  if(current&&current.code!==code){
    current=undefined
    try {sessionStorage.removeItem(key)} catch {}
  }
}

export function forgetPlayer(token:string){
  try {
    if(restore<Seat|null>('last-player',null)?.token===token)localStorage.removeItem('taptrum-last-player')
  } catch {}
}

export function forgetSeat(){
  const previous=current
  current=undefined
  try {
    sessionStorage.removeItem(key)
    if(previous)forgetPlayer(previous.token)
  } catch { /* Joining works even if the browser blocks storage. */ }
}

export function saveSeat(seat:Credentials){
  current=seat
  try {sessionStorage.setItem(key,JSON.stringify(current))} catch { /* Keep it in memory. */ }
}

export function rememberPlayer(room:Room|Reservation){
  if(room.me==='host'||(room.phase!=='waiting'&&room.hosting)||!current||current.code!==room.code)return
  const player=room.phase==='waiting'?room.guest.name:room.players.find(p=>p.id===room.me)?.name
  if(!player)return
  if(current.player===player&&Date.now()-(current.updated??0)<60_000)return
  current={...current,player,updated:Date.now()}
  store('last-player',current)
}

export function previousPlayer(code:string){
  const seat=restore<Seat|undefined>('last-player',undefined)
  if(!valid(seat)||!seat.player||seat.code!==code||Date.now()-(seat.updated??0)>3*60*60_000)return
  return seat
}
