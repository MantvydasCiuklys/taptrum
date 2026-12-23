import {useEffect,useState} from 'react'
import {Check, Undo2} from 'lucide-react'
import {Face,type Props} from '../players'
import {Hint,Prompt} from './controls'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import {duration} from './round'

function AnswerStrip({pattern,attempt='',reveal=false}:{pattern:string;attempt?:string;reveal?:boolean}){
  return <div className="tile-order">{[...pattern].map((tile,i)=>
    <span key={i} className={reveal?tile===attempt[i]?'right':'miss':attempt[i]?'set':''}>{attempt[i]??'·'}</span>
  )}</div>
}

export default function Recall({room,busy,action}:Props){
  const host=room.me==='host'
  const pattern=room.pattern!
  const [start]=useState(()=>performance.now()+room.endAt-room.serverNow-1000*(duration(room)+30*room.extensions))
  const [now,setNow]=useState(()=>performance.now())
  const [draft,set]=useDraft(room)
  const attempt=/^[1-9]*$/.test(draft)&&draft.length<=pattern.length?draft:''
  const reveal=room.phase==='reveal'
  const submitted=typeof room.answer==='string'
  const cadence=Math.max(625,Math.min(1050,760*room.pace))
  const elapsed=now-start-2000
  const position=Math.floor(elapsed/cadence)
  const watching=position<pattern.length
  const active=watching&&elapsed>=0&&elapsed%cadence<cadence*.78?Number(pattern[position]):null
  useEffect(()=>{
    if(reveal||!watching)return
    // Wake up when a tile lights up or goes dark, and rest in between.
    const beat=elapsed<0?0:elapsed%cadence
    const wait=elapsed<0?-elapsed:(beat<cadence*.78?cadence*.78:cadence)-beat
    const clock=window.setTimeout(()=>setNow(performance.now()),wait+1)
    return ()=>window.clearTimeout(clock)
  },[watching,reveal,elapsed,cadence])
  const entry=submitted?String(room.answer):attempt
  const full=entry.length===pattern.length
  const lock=()=>{if(full&&!submitted&&!busy)action({type:'answer',round:room.round,value:entry})}
  useLastCall(room,submitted,lock)
  const right=(id:string)=>[...String(room.answers?.[id]??'')].filter((tile,i)=>tile===pattern[i]).length
  if(reveal)return <>
    <Prompt title="The sequence" caption={pattern.length+' tiles'}/>
    <AnswerStrip pattern={pattern} attempt={pattern}/>
    <div className="recall-results">{room.players.slice().sort((a,b)=>right(b.id)-right(a.id)).map(p=><div key={p.id}>
      <Face player={p} small me={room.me}/>
      <AnswerStrip pattern={pattern} attempt={String(room.answers?.[p.id]??'')} reveal/>
    </div>)}</div>
  </>
  const caption=watching?'Memorize the order':host?'Play it back on your phone':'Repeat the sequence'
  return <>
    <h1 className="recall-title">{caption}</h1>
    <div className="tile-matrix">
      {Array.from({length:9},(_,i)=>
        <button key={i} disabled={watching||host||full||busy||submitted}
          className={active===i+1?'lit':''} onClick={()=>set(value=>value+(i+1))}>{i+1}</button>)}
    </div>
    {watching?<p className="phone-help" aria-live="polite">{position<0?'Get ready…':'Tile '+(position+1)+' of '+pattern.length+(active?' · '+active:'')}</p>:
    !host&&<>
      <AnswerStrip pattern={pattern} attempt={entry}/>
      {submitted?<Hint label="Sequence locked in" positive/>:<div className="sequence-controls">
        <button className="secondary" disabled={busy||!entry} onClick={()=>set(value=>value.slice(0,-1))}><Undo2/>Undo</button>
        <button className="primary" disabled={busy||!full} onClick={lock}>Lock in<Check/></button>
      </div>}
    </>}
  </>
}
