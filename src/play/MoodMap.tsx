import {useId,useState,type CSSProperties,type PointerEvent} from 'react'
import {Check,MapPin,Move,Target} from 'lucide-react'
import {moodPin,moodPoints,pinDistance,pinPosition,validPin} from '../../shared/mood.mjs'
import {Face,type Props} from '../players'
import Avatar from '../Avatar'
import type {Room} from '../protocol'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import {nudge} from '../haptics'
import './mood.css'

type Position={x:number;y:number}
const styleAt=({x,y}:Position)=>({left:x+'%',top:100-y+'%'})
const clamp=(v:number)=>Math.max(0,Math.min(100,v))

// Keep coincident guesses legible. The small dots and the end of each
// leader line stay at the true coordinates used to calculate the scores.
function nearby(p:Position,taken:Position[],scaleY:number){
  for(let ring=0;ring<=7;ring++){
    const n=ring*8||1
    for(let i=0;i<n;i++){
      const angle=Math.PI*2*i/n
      const x=clamp(p.x+ring*12*Math.cos(angle))
      const y=clamp(p.y+ring*12*Math.sin(angle))
      if(Math.abs(y-scaleY)<15&&Math.abs(x-50)>9)continue
      if((y<5||y>95)&&Math.abs(x-50)<34)continue
      if(taken.every(other=>Math.hypot(x-other.x,y-other.y)>=11.7))return {x,y}
    }
  }
  return p
}

function guessesFor(room:Room,target:number,scaleY:number){
  const pin=pinPosition(target)
  const taken=[pin,{...pin,y:pin.y+(pin.y>84?-10:10)}]
  return room.players.flatMap(player=>{
    const guess=room.answers?.[player.id]
    if(player.id===room.featured||typeof guess!=='number')return []
    return [{player,point:pinPosition(guess),distance:pinDistance(guess,target),gain:moodPoints(guess,target)}]
  }).sort((a,b)=>a.distance-b.distance).map((guess,i)=>{
    const label=nearby(guess.point,taken,scaleY)
    taken.push(label)
    return {...guess,label,index:i+1}
  })
}

function PinSurface({axes,point,move}:{axes:string[];point?:Position;move:(x:number,y:number)=>void}){
  const description=useId()
  function drag(e:PointerEvent<HTMLButtonElement>){
    if(!e.isPrimary||!e.currentTarget.hasPointerCapture(e.pointerId))return
    const rect=e.currentTarget.getBoundingClientRect()
    move(100*(e.clientX-rect.left)/rect.width,100*(rect.bottom-e.clientY)/rect.height)
  }
  const {x,y}=point??{x:50,y:50}
  return <>
    <button className="pin-surface" aria-label="Place pin" aria-describedby={description}
      onPointerDown={e=>{
        if(e.button!==0||!e.isPrimary)return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag(e)
      }}
      onPointerMove={drag}
      onPointerUp={e=>{if(e.isPrimary&&e.currentTarget.hasPointerCapture(e.pointerId))nudge(12)}}
      onClick={e=>{if(e.detail===0){move(x,y);nudge(12)}}}
      onKeyDown={e=>{
        const step=e.shiftKey?1:5
        switch(e.key){
          case 'ArrowLeft':move(x-step,y);break
          case 'ArrowRight':move(x+step,y);break
          case 'ArrowUp':move(x,y+step);break
          case 'ArrowDown':move(x,y-step);break
          case 'Home':move(50,50);break
          default:return
        }
        e.preventDefault()
        if(!e.repeat)nudge(10)
      }}/>
    <span id={description} className="mood-sr" aria-live="polite">
      {point?'Pin at '+x+' across, '+y+' up. ':'Press Enter to start at the center. '}
      Use the arrow keys. Left to right, {axes[0]} to {axes[1]}. Bottom to top, {axes[2]} to {axes[3]}.
    </span>
  </>
}

export default function MoodMap({room,busy,action}:Props){
  const [draft,setDraft]=useDraft(room)
  const [highlight,focus]=useState('')
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const star=room.players.find(p=>p.id===room.featured)!
  const mine=star.id===room.me
  const axes=room.axes!
  const locked=room.answer!==undefined
  const editable=!host&&!reveal&&!locked&&!busy
  const pin=locked?Number(room.answer):draft?Number(draft):undefined
  const lock=()=>{if(pin!==undefined&&validPin(pin)&&!locked&&!busy)action({type:'answer',value:pin,round:room.round})}
  useLastCall(room,locked,lock)
  const target=room.answers?.[star.id]
  const placed=typeof target==='number'
  const point=reveal?placed?pinPosition(target):undefined:validPin(pin)?pinPosition(pin):undefined
  // Move both labels together if the featured pin would obscure either.
  const scaleY=point&&Math.abs(point.x-50)>10&&point.y>=27&&point.y<=61?15:50
  const guesses=reveal&&placed?guessesFor(room,target,scaleY):[]
  const chosen=guesses.find(g=>g.player.id===highlight)||guesses.find(g=>g.player.id===room.me)||guesses[0]
  const together=chosen?guesses.filter(g=>g.distance===chosen.distance):[]
  const title=mine?'Your take':reveal?star.name+'’s take':'Predict '+star.name+'’s pin'
  const hint=mine?'Rate it on both scales. Friends guess your pin.':'Guess both ratings with one pin.'
  return <section className={'mood-map'+(reveal?' revealed':'')}>
    <div className="mood-heading">
      <div className="mood-person"><Face player={star} small/>{title}</div>
      <h1>{room.prompt}</h1>
      {!reveal&&<p>{host?star.name+' places a pin. Everyone else guesses where.':hint}</p>}
      {reveal&&!placed&&<p>No pin from {star.name} this round. Nobody scored.</p>}
      {reveal&&placed&&!guesses.length&&<p>Nobody guessed this time.</p>}
      {reveal&&chosen&&<p className="mood-insight">
        {together.length>1&&chosen.distance<=6?together.length===2?together.map(g=>g.player.id===room.me?'You':g.player.name).join(' and '):together.length+' players':
          chosen.player.id===room.me?'You':chosen.player.name}
        {chosen.distance<1?' landed right on the pin!':chosen.distance<=6?' hit the bullseye!':
          ' landed '+Math.round(chosen.distance)+' steps away.'}
      </p>}
    </div>
    <div className="mood-square">
      <div className="mood-field">
        <div className="mood-axes" aria-hidden="true" style={{'--readout':100-scaleY+'%'} as CSSProperties}>
          {axes.map((label,i)=><span key={i}>{label}</span>)}
        </div>
        {editable&&<PinSurface axes={axes} point={point} move={(x,y)=>setDraft(String(moodPin(x,y)))}/>}
        {!point&&<div className="mood-empty">
          {host||reveal?<Target/>:<><Move/><span>Tap the map</span></>}
        </div>}
        {point&&<>
          {reveal&&<div className="mood-ring" style={styleAt(point)}/>}
          <div className="pin-crosshair" style={styleAt(point)}/>
          {!!guesses.length&&<svg className="mood-lines" viewBox="0 0 100 100" aria-hidden="true">
            {guesses.map(({point:p,label,player})=><g key={player.id}>
              <line x1={p.x} y1={100-p.y} x2={label.x} y2={100-label.y}/>
              <circle cx={p.x} cy={100-p.y} r=".9"/>
            </g>)}
            {chosen&&<line className="selected-line" x1={chosen.point.x} y1={100-chosen.point.y} x2={point.x} y2={100-point.y}/>}
          </svg>}
          <div className={'mood-point'+(point.y>84?' inverted':'')} style={styleAt(point)}><MapPin/></div>
          {guesses.map(g=><span className={'guess-dot'+(chosen===g?' selected':'')} aria-hidden="true"
            style={{...styleAt(g.label),'--order':g.index} as CSSProperties} key={g.player.id}><Avatar index={g.player.avatar} size={30}/></span>)}
        </>}
      </div>
    </div>
    {!reveal&&!host&&<div className="mood-submit">
      {locked?<p role="status"><Check/>Pin locked in</p>:
        <button className="primary" disabled={pin===undefined||busy}
          onClick={lock}>
          <MapPin/>{mine?'Lock in my pin':'Lock in my guess'}
        </button>}
    </div>}
    {guesses.length>0&&<div className="mood-guesses" role="group" aria-label="Compare guesses">
      {guesses.map(g=><button key={g.player.id} aria-pressed={g===chosen} onClick={()=>focus(g.player.id)}>
        <Avatar index={g.player.avatar} size={26}/><span>{g.player.id===room.me?'You':g.player.name}</span>
        <strong className={g.gain?'positive':undefined}>{g.gain?'+'+g.gain.toLocaleString():'0'}</strong>
      </button>)}
    </div>}
  </section>
}
