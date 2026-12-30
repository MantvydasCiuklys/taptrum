import {lazy,Suspense,useState} from 'react'
import {CheckCircle2, LogOut, QrCode, UsersRound, Radio} from 'lucide-react'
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
  return <div className="arrival-count" role="status"><UsersRound/>{n} {n===1?'player':'players'} joining next game</div>
}

export function Invite({room}:{room:Room}){
  const [open,toggle]=useState(false)
  const n=room.waitingCount??0
  const dropIn=!games[room.game].seconds&&room.phase==='play'
  const full=atCapacity(room)
  return <>
    <button className="invite-button" onClick={()=>toggle(true)} aria-label={(full?'Rejoin room ':'Invite to room ')+room.code} title={full?'Room full · Scan to rejoin':dropIn?'Join '+games[room.game].title:'Invite for the next game'}>
      <QrCode/><span>{room.hosting?full?'Rejoin room ':'Invite to room ':''}{room.code}</span>
      {n>0&&<b aria-label={n+' joining next game'}>{n}</b>}
    </button>
    {open&&<Modal close={()=>toggle(false)} className="invite-now">
      <ModalTitle>{full?'Room full':dropIn?'Join '+games[room.game].title:'Join next game'}</ModalTitle>
      <p>{full?'All 12 seats are taken. Use the invite link or scan on your original phone to rejoin.':dropIn?'Scan or open the link to play right away.':'Scan or open the link to save a spot for the next game.'}</p>
      <Suspense fallback={<p role="status">Getting the room code…</p>}>
        <JoinCard room={room} compact/>
      </Suspense>
      <ArrivalCount room={room}/>
    </Modal>}
  </>
}

type Live = NonNullable<Reservation['live']>

function TryQuestion({quiz,paused}:{quiz:NonNullable<Live['quiz']>;paused?:boolean}){
  const [pick,select]=useState<number>()
  const locked=quiz.correct!==undefined
  const note=paused?'Round paused':locked?pick===quiz.correct?'You got it!':'Answer revealed':
    pick!==undefined?'Your pick is in. Only you can see it.':'Play along for fun. Your pick is private.'
  return <section className="watch-quiz">
    <h3>{quiz.question}</h3>
    <div>{quiz.choices.map((choice,i)=><button disabled={paused||locked} aria-pressed={pick===i} key={i}
      className={quiz.correct===i?'correct':''} onClick={()=>select(i)}>
      {quiz.correct===i&&<CheckCircle2 aria-label="Correct"/>}{choice}
    </button>)}</div>
    <small role="status">{note}</small>
  </section>
}

function Spectator({live,game}:{live:Live;game:Room['game']}){
  const label=live.paused?'Paused':live.phase==='reveal'?'Results':live.phase==='final'?'Final scores':'Live'
  return <section className="watch-live" aria-label="Spectator view">
    <div className="running-now">
      <img alt="" src={'/games/'+game+'.webp'}/>
      <div><small><Radio/>{label}{live.total>0&&live.phase!=='final'?' · Round '+live.round+' / '+live.total:''}</small>
        <strong>{games[game].title}</strong></div>
    </div>
    {live.quiz&&<TryQuestion key={live.quiz.question} quiz={live.quiz} paused={live.paused}/>}
    {live.scores?.length?<ol aria-label="Live scores">
      {live.scores.map(player=><li key={player.name}>
        {!!live.scores![0].score&&<span>{live.scores!.findIndex(p=>p.score===player.score)+1}</span>}
        <Avatar index={player.avatar} size={26}/><b>{player.name}</b>
        <strong>{player.score.toLocaleString()}</strong>
      </li>)}
    </ol>:<p>{live.count} playing · {games[game].line}</p>}
  </section>
}

export function Reserved({seat,leave}:{seat:Reservation;leave:()=>void}){
  const {guest}=seat
  return <main className="room reserved">
    <div className="in-label"><Avatar index={guest.avatar} size={30}/>{guest.name} · Room {seat.code}</div>
    <h1>{seat.resting?'Your seat is saved':'You’re up next'}</h1>
    <p>Keep this page open. You’ll join automatically when the lobby reopens.</p>
    {seat.live?<Spectator live={seat.live} game={seat.game}/>:<div className="running-now">
      <img alt="" src={'/games/'+seat.game+'.webp'}/>
      <div><small>Current game</small><strong>{games[seat.game].title}</strong></div>
    </div>}
    <button className="text-button" onClick={leave}><LogOut/>Give up my spot</button>
  </main>
}
