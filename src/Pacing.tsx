import { useEffect, useState } from 'react'
import { ArrowRight, Check, CircleCheckBig, FastForward, Pause, Play, Users, X } from 'lucide-react'
import { games } from './games'
import { Face, type Props } from './players'
import { GameArt } from './GameArt'
import { play } from './sound'
import type { Room } from './protocol'
import './pacing.css'
import {reviewPending} from './play/QuestionReview'

export function Seconds({room,tick=false}:{room:Room;tick?:boolean}){
  const [until]=useState(()=>(tick&&room.receivedAt?room.receivedAt:Date.now())+room.endAt-room.serverNow)
  const read=()=>Math.max(0,Math.ceil((until-Date.now())/1000))
  const [seconds,set]=useState(read)
  useEffect(()=>{
    const id=window.setInterval(()=>set(read()),125)
    return ()=>window.clearInterval(id)
  },[until])
  useEffect(()=>{
    if(tick&&seconds>0&&seconds<4&&(room.me==='host'||room.hosting)&&!room.display)play('tick')
  },[tick,seconds,room.me,room.hosting,room.display])
  return <span role="timer">{tick?seconds||'Go':seconds}</span>
}

export function ReadyCheck({room,busy,action}:Props){
  const game=games[room.game]
  const canRun=!room.display&&(room.me==='host'||room.remote===room.me)
  const roster=room.players.filter(p=>!p.resting&&!p.left)
  const online=roster.filter(p=>p.connected)
  const accepted=online.filter(p=>room.flow?.accepted?.includes(p.id))
  const canReply=!room.display&&!room.flow?.force&&online.some(p=>room.me===p.id)
  const ready=accepted.some(p=>p.id===room.me)
  const needed=game.min-online.length
  const countdown=!!room.endAt
  const note=needed>0?'Waiting for '+needed+' more '+(needed===1?'player':'players'):
    room.flow?.force==='queued'?'Next in the queue':room.flow?.force?'The host is starting':
    accepted.length===roster.length?'Everyone’s ready':accepted.length+' of '+roster.length+' ready'
  return <main className="ready-screen">
    <div className="ready-heading"><GameArt id={room.game} priority/>
      <span>Room {room.code}<strong>{game.title}</strong></span>
    </div>
    <section className="ready-body">
      <div className="ready-count" aria-live="polite">
        {countdown?<Seconds room={room} key={room.endAt} tick/>:<Users/>}
      </div>
      <h1>{countdown?'Starting soon':canReply&&!ready?'Ready to play?':'Ready check'}</h1>
      <p role="status">{note}</p>
      {canReply&&(!canRun||!ready)&&<button className={ready?'secondary':'primary'} disabled={busy}
        onClick={()=>action({type:'ready',ready:!ready})}>
        {ready?<><Check/>Ready · Undo</>:<><CircleCheckBig/>I’m ready</>}
      </button>}
      {canRun&&<div className="ready-actions">
        <button className="secondary" disabled={busy} onClick={()=>action({type:'cancelReady'})}>
          <X/>{countdown?'Stop countdown':'Cancel check'}
        </button>
        {!countdown&&<button className="primary" disabled={busy||needed>0} onClick={()=>action({type:'overrideReady'})}>
          <Play/>Start anyway
        </button>}
      </div>}
      {room.players.some(p=>p.resting&&p.id===room.me)&&<p>You’re sitting out this game.</p>}
    </section>
    {!room.flow?.force&&<ul className="ready-players">{roster.map(p=>
      <li key={p.id} className={accepted.includes(p)?'confirmed':''}>
        <Face player={p} small/>
        {accepted.includes(p)?<CircleCheckBig aria-label="Ready"/>:<i aria-label="Waiting"/>}
      </li>)}
    </ul>}
    {room.flow?.force==='queued'&&<p className="ready-line">{game.line}</p>}
    {canRun&&online.length<roster.length&&<p className="ready-line">Offline players will keep their seats and sit out this game.</p>}
  </main>
}

export function AutoNext({room,busy,action}:Props){
  const flow=room.flow
  if(!flow||flow.kind==='ready')return null
  const control=!room.display&&(room.me==='host'||room.me===room.remote)
  const countdown=!!room.endAt&&!flow.held
  const title=flow.kind==='queue'?(room.queue[0]?games[room.queue[0]].title:'Next game'):
    room.round===room.total?'Final scores':room.game==='flip'?'Next player':'Next round'
  return <div className="auto-next">
    <span><FastForward/>{title}{countdown?<> in <b><Seconds room={room} key={room.endAt}/>s</b></>:' · On hold'}</span>
    {control&&!reviewPending(room)&&<button className="secondary" disabled={busy||(!countdown&&room.crewShortage==='offline')}
      onClick={()=>action({type:'holdAdvance',held:countdown})}>
      {countdown?<><Pause/>Hold</>:<><ArrowRight/>Resume</>}
    </button>}
  </div>
}
