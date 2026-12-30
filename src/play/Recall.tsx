import {useEffect,useState} from 'react'
import {Check, Undo2} from 'lucide-react'
import {Face,type Props} from '../players'
import {Hint,Prompt} from './controls'
import {useDraft} from './useDraft'
import {useDisplayPages} from './useDisplayPages'
import {useLastCall} from './useLastCall'
import {duration} from './round'

function AnswerStrip({pattern,attempt='',reveal=false}:{pattern:string;attempt?:string;reveal?:boolean}){
  const match=[...pattern].filter((tile,i)=>tile===attempt[i]).length
  const label=reveal?(attempt?match+' of '+pattern.length+' correct. ':'No attempt. '):''
  return <div className="tile-order" role="img" aria-label={label+(attempt?attempt.split('').join(', '):'Empty sequence')}>{[...pattern].map((tile,i)=>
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
    // Wake at each flash boundary. A backgrounded phone can catch up
    // immediately without replaying the ticks it missed.
    const boundary=elapsed<0?0:cadence*(position+(active ? .78 : 1))
    const clock=window.setTimeout(()=>setNow(performance.now()),Math.max(1,Math.ceil(start+2000+boundary-performance.now())))
    return ()=>window.clearTimeout(clock)
  },[active,cadence,elapsed,position,reveal,start,watching])
  const entry=submitted?String(room.answer):attempt
  const full=entry.length===pattern.length
  const lock=()=>{if(full&&!submitted&&!busy)action({type:'answer',round:room.round,value:entry})}
  useLastCall(room,submitted||!full,lock)
  useEffect(()=>{
    if(host||watching||reveal||submitted||busy||room.practice)return
    function press(event:KeyboardEvent){
      if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||document.querySelector('dialog[open]'))return
      if((event.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable]'))return
      if(/^[1-9]$/.test(event.key)&&!full)set(attempt+event.key)
      else if(event.key==='Backspace'&&attempt)set(attempt.slice(0,-1))
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown',press)
    return ()=>window.removeEventListener('keydown',press)
  },[host,watching,reveal,submitted,busy,room.practice,full,attempt,set])
  const right=(id:string)=>[...String(room.answers?.[id]??'')].filter((tile,i)=>tile===pattern[i]).length
  const {visible,pages,index}=useDisplayPages(room,reveal?room.players.slice().sort((a,b)=>right(b.id)-right(a.id)):[],room.tvDistance?4:6,4200)
  if(reveal&&room.players.length===1){
    const id=room.players[0].id
    const played=String(room.answers?.[id]??'')
    const matches=right(id)
    return <div className="recall-check">
      <Prompt title={!played?'No sequence entered':matches===pattern.length?'Perfect sequence':matches+' of '+pattern.length+' matched'}
        caption={matches===pattern.length?'300 bonus points':'The sequence'}/>
      <AnswerStrip pattern={pattern} attempt={pattern}/>
      {played&&<><p>{host?room.players[0].name+'’s sequence':'Your sequence'}</p>
        <AnswerStrip pattern={pattern} attempt={played} reveal/></>}
    </div>
  }
  if(reveal)return <>
    <Prompt title="The sequence" caption={pages>1?'Attempts · '+(index+1)+' / '+pages:pattern.length+' tiles'}/>
    <AnswerStrip pattern={pattern} attempt={pattern}/>
    <div className="recall-results" data-paged={pages>1}>{visible.map(p=><div key={p.id}>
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
          className={active===i+1?'lit':''} onClick={()=>set(attempt+(i+1))}>{i+1}</button>)}
    </div>
    {watching?<p className="phone-help" aria-live="polite">{position<0?'Get ready…':'Tile '+(position+1)+' of '+pattern.length+(active?' · '+active:'')}</p>:
    !host&&<>
      <AnswerStrip pattern={pattern} attempt={entry}/>
      {submitted?<Hint label="Sequence locked in" positive/>:<div className="sequence-controls">
        <button className="secondary" disabled={busy||!entry} onClick={()=>set(attempt.slice(0,-1))}><Undo2/>Undo</button>
        <button className="primary" disabled={busy||!full} onClick={lock}>Lock in<Check/></button>
      </div>}
    </>}
  </>
}
