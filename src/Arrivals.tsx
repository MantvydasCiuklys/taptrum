import {lazy,Suspense,useState} from 'react'
import {CheckCircle2, LogOut, QrCode, UsersRound} from 'lucide-react'
import Avatar from './Avatar'
import {Modal,ModalTitle} from './Dialog'
import {atCapacity} from './players'
import {games} from './games'
import type {Reservation,Room} from './protocol'
import './arrivals.css'

const JoinCard=lazy(async()=>({default:(await import('./JoinCard')).JoinCard}))

export function ArrivalCount({room}:{room:Room}){
  const n=room.waitingCount??0
  if(!n)return null
  return <div className="arrival-count" role="status"><UsersRound/>{n} {n===1?'player':'players'} joining next {room.lateJoin?'round':'game'}</div>
}

export function Invite({room}:{room:Room}){
  const [open,toggle]=useState(false)
  const n=room.waitingCount??0
  const soon=room.lateJoin?'round':'game'
  const dropIn=!games[room.game].seconds&&room.phase==='play'
  const full=atCapacity(room)
  return <>
    <button className="invite-button" onClick={()=>toggle(true)} aria-label={(full?'Rejoin room ':'Invite to room ')+room.code} title={full?'Room full · Scan to rejoin':dropIn?'Join '+games[room.game].title:'Invite for the next '+soon}>
      <QrCode/><span>{room.hosting?full?'Rejoin room ':'Invite to room ':''}{room.code}</span>
      {n>0&&<b role="img" aria-label={n+' joining next '+(room.lateJoin?'round':'game')}>{n}</b>}
    </button>
    {open&&<Modal close={()=>toggle(false)} className="invite-now">
      <ModalTitle>{full?'Room full':dropIn?'Join '+games[room.game].title:'Join next '+soon}</ModalTitle>
      <p>{full?'All 12 seats are taken. Use the invite link or scan on your original phone to rejoin.':dropIn?'Scan or open the link to play right away.':'Scan or open the link to '+(room.lateJoin?'join from the next round.':'save a spot for the next game.')}</p>
      <Suspense fallback={<p role="status">Getting the room code…</p>}>
        <JoinCard room={room} compact/>
      </Suspense>
      <ArrivalCount room={room}/>
    </Modal>}
  </>
}

export function Reserved({seat,leave}:{seat:Reservation;leave:()=>void}){
  const {guest}=seat
  return <main className="room reserved">
    <Avatar index={guest.avatar} size={76}/>
    <div className="in-label"><CheckCircle2/>{guest.name} · Room {seat.code}</div>
    <h1>{seat.resting?'Your seat is saved':seat.nextRound?'You’re in from the next round':'You’re in for the next game'}</h1>
    <p>{seat.resting?'You’re sitting this one out. You’ll be back in the lobby automatically when this game ends.':seat.nextRound?'Keep this page open. You’ll join automatically.':'Keep this page open. You’ll join automatically when the host returns to the lobby.'}</p>
    <div className="running-now">
      <img alt="" src={'/games/'+seat.game+'.webp'}/>
      <div><small>Current game</small><strong>{games[seat.game].title}</strong></div>
    </div>
    {seat.nextRound&&<p className="running-rules">{games[seat.game].rules}</p>}
    <button className="text-button" onClick={leave}><LogOut/>Give up my spot</button>
  </main>
}
