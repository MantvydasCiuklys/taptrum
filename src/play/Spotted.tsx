import {useEffect,useRef,useState} from 'react'
import {Check,Eye,RefreshCw,Sparkles,Star,X} from 'lucide-react'
import {completed,oneAway} from '../../shared/spotted.mjs'
import Avatar from '../Avatar'
import type {Props} from '../players'
import type {Room} from '../protocol'
import {play} from '../sound'
import {useDisplayPages} from './useDisplayPages'
import './spotted.css'

type View=Pick<Props,'room'>
const linesLabel=(n:number)=>n+(n===1?' line':' lines')

function progress(room:Room){
  const {stats,archived}=room.spotted!
  return {
    cards:stats.length+(archived?.cards??0),
    marks:stats.reduce((n,card)=>n+card.hits,archived?.marks??0),
    lines:stats.reduce((n,card)=>n+card.lines,archived?.lines??0),
    withLine:stats.filter(card=>card.lines>0).length+(archived?.withLine??0),
  }
}

function LineMark({marked=[2,4,6]}:{marked?:number[]}){
  const x=(i:number)=>8+16*(i%3)
  const y=(i:number)=>8+16*Math.floor(i/3)
  return <svg className="spot-symbol" viewBox="0 0 48 48" aria-hidden="true">
    {completed(marked).map(([a,,b])=><line key={a+'-'+b} x1={x(a)} y1={y(a)} x2={x(b)} y2={y(b)}
      stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>)}
    {Array.from({length:9},(_,i)=><circle key={i} cx={x(i)} cy={y(i)}
      r={marked.includes(i)?6:4.5} fill="currentColor" opacity={marked.includes(i)?1:.28}/>)}
  </svg>
}

function Latest({room}:View){
  const {last}=room.spotted!
  const player=room.players.find(p=>p.id===last?.id)
  const who=room.me===player?.id?'You':player?.name
  return <div className="spot-latest" role="status" aria-atomic="true">
    {last&&who?<div key={last.id+last.prompt} className={last.newLines?'spot-celebrate':''}>
      {last.newLines?<Sparkles aria-hidden="true"/>:<Eye aria-hidden="true"/>}
      <div>
        <strong>{who} {last.newLines===0?'spotted':last.newLines===1?'made a line!':'made '+last.newLines+' lines at once!'}</strong>
        <span>{last.prompt}</span>
      </div>
    </div>:<p>Put your phone down between sightings. Phrases in any language count.</p>}
  </div>
}

function SharedBoard({room}:View){
  const {stats}=room.spotted!
  const {lines,cards,withLine}=progress(room)
  const {visible,index,pages}=useDisplayPages(room,stats,room.tvDistance?6:8)
  return <section className="spotted-stage spot-tv">
    <header>
      <div>
        <h1>{room.practice?room.prompt:cards>0&&withLine===cards?'Every card made a line!':'Keep an eye out'}</h1>
        <p>Tap a moment when you spot it. Make a line of three across, down or diagonally.</p>
      </div>
      <div className="spot-total">
        <LineMark/>
        <strong>{linesLabel(lines)}</strong>
        <span>{withLine} of {cards} {cards===1?'card':'cards'} with a line</span>
      </div>
    </header>
    <Latest room={room}/>
    <ul className="spot-guests" aria-label="Guests in the room">{visible.map(({id,hits,lines})=>{
      const p=room.players.find(p=>p.id===id)
      if(!p)return null
      return <li key={id}>
        <Avatar index={p.avatar} size={36}/>
        <div><strong title={p.name}>{p.name}</strong>
          <span>{hits===9?'Full card!':hits+' marked'} · {linesLabel(lines)}</span>
        </div>
      </li>
    })}</ul>
    {pages>1&&<p className="spot-page">Players · {index+1} / {pages}</p>}
  </section>
}

// The buttons cover each stroke except for the short links between squares.
// Intersecting rows, columns and diagonals can all remain visible at once.
function Connections({lines}:{lines:number[][]}){
  const x=(i:number)=>1+2*(i%3)
  const y=(i:number)=>1+2*Math.floor(i/3)
  return <svg className="spot-links" aria-hidden="true" viewBox="0 0 6 6" preserveAspectRatio="none">
    {lines.map(([a,,b])=><line key={a+'-'+b} x1={x(a)} y1={y(a)} x2={x(b)} y2={y(b)}
      vectorEffect="non-scaling-stroke" strokeWidth="4" stroke="currentColor"/>)}
  </svg>
}

function Card({room,action,busy}:Props){
  const {card=[],marked=[],swapped}=room.spotted!
  const [redraw,choose]=useState(false)
  const full=marked.length===9
  const replacing=redraw&&!swapped&&!full
  const lines=completed(marked)
  const linked=new Set(lines.flat())
  const close=oneAway(marked)
  const group=progress(room)
  const previous=useRef(lines.length)
  useEffect(()=>{
    if(lines.length>previous.current)play('ready')
    previous.current=lines.length
  },[lines.length])
  useEffect(()=>{
    if(!replacing)return
    const dismiss=()=>{if(document.hidden)choose(false)}
    document.addEventListener('visibilitychange',dismiss)
    return ()=>document.removeEventListener('visibilitychange',dismiss)
  },[replacing])

  function tap(slot:number){
    const markedAlready=marked.includes(slot)
    if(busy||replacing&&markedAlready)return
    const op=replacing?'swap':markedAlready?'clear':'mark'
    action({type:'spot',round:room.round,slot,prompt:card[slot],op},ack=>{
      if(op==='swap'&&ack.ok)choose(false)
    })
  }

  const guide=replacing?'Choose an unmarked square. You get one redraw.':
    full?'Full card! All eight lines. Tap to undo.':
    close.size?'Spot a moment with a gold ring to finish a line.':
    'Tap when it happens. Tap again to undo. Aim for three in a line.'
  return <section className={'spotted-stage spot-phone'+(replacing?' replacing':'')}
    onKeyDown={e=>{if(replacing&&e.key==='Escape'){e.preventDefault();choose(false)}}}>
    <header>
      <h1>{room.practice?room.prompt:'Your card'}</h1>
      <span><b>{marked.length} / 9</b> marked</span>
    </header>
    <p className="spot-guide" role="status">{guide}</p>
    <div className="spot-card" role="group" aria-label={replacing?'Choose a moment to replace':'Your nine moments'}>
      <Connections lines={lines}/>
      {card.map((prompt,slot)=>{
        const hit=marked.includes(slot)
        const connected=linked.has(slot)
        const chance=!replacing&&close.has(slot)
        return <button key={slot} type="button" className={connected?'linked':hit?'marked':chance?'one-away':''}
          aria-label={(replacing&&!hit?'Replace ':'')+prompt+(connected?', in a completed line':chance?', completes a line':'')}
          aria-pressed={hit} disabled={busy||replacing&&hit} onClick={()=>tap(slot)}>
          <span className="spot-dot" aria-hidden="true">
            {connected?<Star fill="currentColor"/>:hit?<Check/>:replacing?<RefreshCw/>:null}
          </span>
          <span>{prompt}</span>
        </button>
      })}
    </div>
    <div className="spot-tools">
      <div aria-live="polite">
        <strong>{linesLabel(lines.length)} on your card</strong>
        <span>{group.cards>1?linesLabel(group.lines)+' in the room':full?'Every line complete':lines.length?'Try for another line':'Get three in a line'}</span>
      </div>
      {swapped?<span className="spot-used"><Check/>Redraw used</span>:!full&&
        <button className="secondary" disabled={busy} aria-pressed={replacing} onClick={()=>choose(!replacing)}>
          {replacing?<><X/>Cancel</>:<><RefreshCw/>Redraw one</>}
        </button>}
    </div>
    {replacing?<p className="spot-caution">Marked squares stay on your card.</p>:<Latest room={room}/>}
  </section>
}

export function SpottedResult({room}:View){
  const {cards,marks,lines,withLine}=progress(room)
  const {marked}=room.spotted!
  const solo=cards===1
  const full=marks>0&&marks===cards*9
  return <section className="spot-result">
    <LineMark marked={marked}/>
    <span>Spotted · {room.prompt}</span>
    <h1>{full?(solo?'Full card!':'Every card filled!'):linesLabel(lines)+(solo?'':' together')}</h1>
    <p>{solo?marks+' of 9 moments spotted':marks+' '+(marks===1?'moment':'moments')+' marked across '+cards+' cards'}</p>
    {full?<strong>All {lines} lines completed</strong>:!solo&&withLine>0&&
      <strong>{withLine===cards?'Every card made a line!':withLine+' of '+cards+' cards made a line.'}</strong>}
    {!solo&&marked&&<p className="spot-personal">{linesLabel(completed(marked).length)} on your card · {marked.length} marked</p>}
  </section>
}

export default function Spotted(props:Props){
  if(props.room.phase==='reveal'||props.room.phase==='final')return <SpottedResult room={props.room}/>
  return props.room.me==='host'?<SharedBoard room={props.room}/>:<Card {...props}/>
}
