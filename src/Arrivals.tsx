import {lazy,Suspense,useState} from 'react'
import {ArrowRight, Check, CheckCircle2, Radio, LogOut, QrCode, UserMinus, UsersRound} from 'lucide-react'
import Avatar from './Avatar'
import {Modal,ModalTitle} from './Dialog'
import {atCapacity,Face,type Props} from './players'
import {games} from './games'
import type {Held,Reservation,Room} from './protocol'
import './arrivals.css'

const JoinCard=lazy(async()=>({default:(await import('./JoinCard')).JoinCard}))

export function ArrivalCount({room}:{room:Room}){
  const n=room.waitingCount??0
  if(!n)return null
  return <div className="arrival-count" role="status"><UsersRound/>{n} {n===1?'player':'players'} joining next {room.lateJoin?'round':'game'}</div>
}

export function Invite({room,action,busy}:Props){
  const [open,toggle]=useState(false)
  const [managing,manage]=useState(false)
  const [leaving,remove]=useState('')
  const others=room.players.filter(p=>!p.left&&p.id!==room.me)
  const chosen=others.find(p=>p.id===leaving)
  const close=()=>{toggle(false);manage(false);remove('')}
  const n=room.waitingCount??0
  const soon=room.lateJoin?'round':'game'
  const dropIn=!games[room.game].seconds&&room.phase==='play'
  const full=atCapacity(room)
  return <>
    <button className="invite-button" onClick={()=>toggle(true)} aria-label={(full?'Rejoin room ':'Invite to room ')+room.code} title="Invite or remove players">
      <QrCode/><span>{room.hosting?full?'Rejoin room ':'Invite to room ':''}{room.code}</span>
      {n>0&&<b role="img" aria-label={n+' joining next '+(room.lateJoin?'round':'game')}>{n}</b>}
    </button>
    {open&&managing&&<Modal close={close} className="invite-now">
      <ModalTitle>{chosen?'Remove '+chosen.name+'?':'Players'}</ModalTitle>
      <p>{chosen?'The game carries on without them. They can join again with the room code, but their score won’t come back.':'Did someone go home, or join by mistake? Tap them to remove them.'}</p>
      {chosen?<div className="dialog-actions">
        <button className="secondary" onClick={()=>remove('')}>Cancel</button>
        <button className="primary danger" disabled={busy} onClick={()=>action({type:'kick',id:chosen.id},close)}>Remove player</button>
      </div>:<div className="pass-on"><div>{others.map(p=><button key={p.id} className="secondary"
        onClick={()=>remove(p.id)}><Face player={p} small/></button>)}</div></div>}
    </Modal>}
    {open&&!managing&&<Modal close={close} className="invite-now">
      <ModalTitle>{full?'Room full':dropIn?'Join '+games[room.game].title:'Join next '+soon}</ModalTitle>
      <p>{full?'All 12 seats are taken. Lost your seat? Scan and enter the same name to come back.':dropIn?'Scan or open the link to play right away.':'Scan or open the link to '+(room.lateJoin?'join from the next round.':'save a spot for the next game.')}</p>
      <Suspense fallback={<p role="status">Getting the room code…</p>}>
        <JoinCard room={room} compact/>
      </Suspense>
      <ArrivalCount room={room}/>
      {others.length>0&&room.phase!=='final'&&<button className="text-button" onClick={()=>manage(true)}><UserMinus/>Remove a player</button>}
    </Modal>}
  </>
}

// A guest lost their phone's seat and is asking for it from another one.
// The host can see who is holding that phone, which the server can't.
export function ComingBack({room,action,busy}:Props){
  const player=room.returning?.[0]
  if(!player)return null
  const answer=(allow:boolean)=>action({type:'letBack',id:player.id,allow})
  return <div className="coming-back" role="alertdialog" aria-label={player.name+' wants to rejoin'}>
    <Avatar index={player.avatar} size={40}/>
    <p><strong>{player.name} is on another phone</strong><span>Let them back in with their score?</span></p>
    <div><button className="secondary small" disabled={busy} onClick={()=>answer(false)}>No</button>
      <button className="primary small" disabled={busy} onClick={()=>answer(true)}><Check/>Let in</button></div>
  </div>
}

export function HostAway({room,action,busy}:Props){
  const [hidden,hide]=useState(false)
  if(hidden)return null
  return <div className="coming-back" role="region" aria-label="Host offline">
    <p><strong>{room.hostAway==='screen'?'The big screen is offline':'The host is offline'}</strong><span>Take over and keep playing on your phones?</span></p>
    <div><button className="secondary small" onClick={()=>hide(true)}>Wait</button>
      <button className="primary small" disabled={busy} onClick={()=>action({type:'takeHost'})}>I’ll host</button></div>
  </div>
}

// A host on their own phone can go home without ending everyone's night.
// held: opening this dialog stopped the clock, so leaving starts it again.
export function PassOn({room,action,busy,held}:Props&{held:boolean}){
  const [chosen,choose]=useState('')
  const heirs=room.players.filter(p=>p.connected&&!p.left&&p.id!==room.me)
  const heir=heirs.find(p=>p.id===chosen)
  if(!heirs.length)return null
  const screen=!room.hosting
  return <div className="pass-on">
    <h3>{screen?'Leave and keep the room going on phones':'Leave and let someone else host'}</h3>
    <div>{heirs.map(p=><button key={p.id} className="secondary" disabled={busy} aria-pressed={p===heir}
      onClick={()=>choose(p===heir?'':p.id)}><Face player={p} small/></button>)}</div>
    {heir&&<button className="primary pass-now" disabled={busy}
      onClick={()=>action({type:'passHost',id:heir.id,resume:held||undefined},()=>{if(!screen)action({type:'leave'})})}><ArrowRight/>Leave and make {heir.name} the host</button>}
  </div>
}

export function OpenRoom({room,busy,open,dismiss}:{room:Held;busy:boolean;open:()=>void;dismiss:()=>void}){
  return <div className="coming-back" role="region" aria-label="Open room">
    <img alt="" src={'/games/720/'+room.game+'.webp'}/>
    <p><strong>Room {room.code} is still open</strong><span>{room.host?'You’re hosting ':'You’re playing '}{games[room.game].title}</span></p>
    <div><button className="secondary small" onClick={dismiss}>Dismiss</button>
      <button className="primary small" disabled={busy} onClick={open}>Return</button></div>
  </div>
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
  const label=live.paused?'Paused':live.phase==='intro'?'Learning the rules':live.phase==='reveal'?'Results':live.phase==='final'?'Final scores':'Live'
  return <section className="watch-live" aria-label="Spectator view">
    <div className="running-now">
      <img alt="" src={'/games/256/'+game+'.webp'}/>
      <div><small><Radio/>{label}{live.round>0&&live.total>0&&live.phase!=='final'?' · Round '+live.round+' / '+live.total:''}</small>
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
    <h1>{seat.resting?'Your seat is saved':seat.nextRound?'You’re in from the next round':'You’re in for the next game'}</h1>
    <p>{seat.resting?'You’re sitting this one out. You’ll be back in the lobby automatically when this game ends.':seat.nextRound?'Keep this page open. You’ll join automatically.':'Keep this page open. You’ll join automatically when the host returns to the lobby.'}</p>
    {seat.live?<Spectator live={seat.live} game={seat.game}/>:<div className="running-now">
      <img alt="" src={'/games/720/'+seat.game+'.webp'}/>
      <div><small>Current game</small><strong>{games[seat.game].title}</strong></div>
    </div>}
    {seat.nextRound&&<p className="running-rules">{games[seat.game].rules}</p>}
    <button className="text-button" onClick={leave}><LogOut/>Give up my spot</button>
  </main>
}
