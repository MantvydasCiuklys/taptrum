import {useState} from 'react'
import {Check,Clock3,Flag,Play,Trophy} from 'lucide-react'
import {Face,type Props} from './players'
import {games} from './games'
import {Seconds} from './Pacing'
import type {Room} from './protocol'
import {useDisplayPages} from './play/useDisplayPages'
import './tiebreak.css'

export function TiebreakRecap({room}:{room:Room}){
  const tie=room.tiebreak
  const ranked=room.players.filter(p=>tie?.guesses?.[p.id]!==undefined)
  const distance=(id:string)=>Math.abs((tie?.guesses?.[id]??0)-(tie?.correct??0))
  ranked.sort((a,b)=>distance(a.id)-distance(b.id))
  const {visible,index,pages}=useDisplayPages(room,ranked,tie?.stage==='done'?12:4)
  if(!tie?.guesses||tie.correct==null)return null
  const guesses=tie.guesses
  const correct=tie.correct
  const nearest=ranked[0]
  const gap=nearest&&distance(nearest.id)
  // The TV already has the complete score table. Show what decided the win
  // next to the answer. Every phone can expand the individual estimates.
  if(room.display&&tie.stage==='done')return <section className="tie-finish">
    <p>{tie.question}</p>
    <div><b>{correct.toLocaleString()} {tie.unit}</b>
      <span>{!nearest?'No estimates':!gap?'Exact guess!':'Closest guess · '+gap.toLocaleString()+' off'}</span>
    </div>
  </section>
  const details=<section className="tie-recap">
    <p>{tie.question}</p>
    <h3>{correct.toLocaleString()} {tie.unit}</h3>
    <p>{tie.fact}</p>
    {!ranked.length?<p>No guesses came in.</p>:<div className="tie-rank">
      {visible.map(p=>{
        const difference=distance(p.id)
        return <div key={p.id} className={tie.leaders.includes(p.id)?'nearest':''}>
          <Face player={p} me={room.me} small/>
          <b>{guesses[p.id].toLocaleString()}</b>
          <span>{difference?difference.toLocaleString()+' off':'Exact!'}</span>
        </div>
      })}
      {pages>1&&<small>Estimates · {index+1} / {pages}</small>}
    </div>}
    {tie.stage==='done'&&<small>Sudden death decides the game win. Original scores stay the same.</small>}
  </section>
  if(tie.stage!=='done')return details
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
      <div className="tie-players">{present.map(p=><Face key={p.id} player={p} me={room.me} small/>)}</div>
      {control&&<button className="secondary" disabled={busy} onClick={()=>action({type:'decideTie',request:'reveal'})}><Flag/>End now</button>}
    </>:<>
      <Trophy className="trophy"/>
      <h1>{retry?'Still tied!':'A tie for first!'}</h1>
      <div className="tie-players">{tied.map(p=><Face key={p.id} player={p} me={room.me} small/>)}</div>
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
