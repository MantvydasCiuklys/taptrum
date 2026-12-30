import {useState} from 'react'
import {Check,Clock3,Flag,Play,Trophy} from 'lucide-react'
import {Face,type Props} from './players'
import {games} from './games'
import {Seconds} from './Pacing'
import type {Room} from './protocol'
import './tiebreak.css'

export function TiebreakRecap({room}:{room:Room}){
  const tie=room.tiebreak
  if(!tie?.guesses||tie.correct==null)return null
  const guesses=tie.guesses
  const correct=tie.correct
  const ranked=room.players.filter(p=>guesses[p.id]!==undefined)
    .sort((a,b)=>Math.abs(guesses[a.id]-correct)-Math.abs(guesses[b.id]-correct))
  const details=<section className="tie-recap">
    <p>{tie.question}</p>
    <h3>{correct.toLocaleString()} {tie.unit}</h3>
    <p>{tie.fact}</p>
    {!ranked.length?<p>No guesses came in.</p>:<div className="tie-rank">
      {ranked.map(p=>{
        const distance=Math.abs(guesses[p.id]-correct)
        return <div key={p.id} className={tie.leaders.includes(p.id)?'nearest':''}>
          <Face player={p} small/>
          <b>{guesses[p.id].toLocaleString()}</b>
          <span>{distance?distance.toLocaleString()+' off':'Exact!'}</span>
        </div>
      })}
    </div>}
    {tie.stage==='done'&&<small>Sudden death decides the game win. Original scores stay the same.</small>}
  </section>
  if(tie.stage!=='done'||room.display)return details
  return <details className="tie-details">
    <summary>Sudden death · {correct.toLocaleString()} {tie.unit}</summary>
    {details}
  </details>
}

export function Tiebreak({room,busy,action}:Props){
  const [value,setValue]=useState('')
  const tie=room.tiebreak!
  const control=!room.display&&(room.me==='host'||room.me===room.remote)
  const tied=room.players.filter(p=>tie.leaders.includes(p.id))
  const present=tied.filter(p=>!p.left)
  const ready=present.length>=2&&present.every(p=>p.connected)
  const competing=tie.eligible?.includes(room.me)&&!room.display
  const live=tie.stage==='answer'
  const retry=tie.stage==='tied'
  return <main className="room results tie-break">
    <span className="kicker">{games[room.game].title} · {live?'Sudden death '+tie.attempt:'Final scores'}</span>
    {live?<>
      <div className="tie-clock"><Clock3/><Seconds room={room} key={room.endAt}/>s</div>
      <h1>{tie.question}</h1>
      {competing?tie.mine!==undefined?<p className="tie-locked" role="status"><Check/>Locked in · {tie.mine.toLocaleString()} {tie.unit}</p>:
        <form className="tie-entry" onSubmit={event=>{
          event.preventDefault()
          if(value&&!busy)action({type:'tiebreakAnswer',value:Number(value)})
        }}>
          <label><input inputMode="numeric" autoComplete="off" placeholder="0" aria-label="Your estimate"
            value={value} onChange={event=>setValue(event.target.value.replace(/[^0-9]/g,'').slice(0,6))}/>
            <span>{tie.unit}</span>
          </label>
          <button type="submit" className="primary" disabled={!value||busy}>Lock in estimate</button>
        </form>:<p>Only the tied leaders answer. Closest to the number wins.</p>}
      <p className="tie-progress" role="status">{tie.count} of {tie.eligible?.length} guesses in</p>
      <div className="tie-players">{present.map(p=><Face key={p.id} player={p} small/>)}</div>
      {control&&<button className="secondary" disabled={busy} onClick={()=>action({type:'decideTie',request:'reveal'})}><Flag/>End now</button>}
    </>:<>
      <Trophy className="trophy"/>
      <h1>{retry?'Still tied!':'A tie for first!'}</h1>
      <div className="tie-players">{tied.map(p=><Face key={p.id} player={p} small/>)}</div>
      {retry?<TiebreakRecap room={room}/>:<p>{tied[0]?.score.toLocaleString()} points each</p>}
      <p>{retry?'Ask another question or share the win.':'In sudden death, the leaders estimate a number. Closest wins.'}</p>
      {control?<div className="tie-actions">
        <button className="primary" disabled={busy||!ready}
          onClick={()=>action({type:'decideTie',request:'start'})}><Play/>{retry?'Another question':'Sudden death'}</button>
        <button className="secondary" disabled={busy}
          onClick={()=>action({type:'decideTie',request:'keep'})}>Share the win</button>
      </div>:<p>Waiting for the host to choose.</p>}
      {!ready&&<p role="status">{present.length<2?'At least two leaders need to be in the room.':'Waiting for all leaders to reconnect.'}</p>}
      {room.autoSeconds&&!!room.queue.length?<p className="tie-paused">The game queue is on hold.</p>:null}
    </>}
  </main>
}
