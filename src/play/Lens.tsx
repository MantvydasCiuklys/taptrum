import {useLayoutEffect,useRef,useState,type CSSProperties} from 'react'
import {ArrowLeft,ArrowRight,CheckCircle2,ImageOff,RefreshCw,Star,X} from 'lucide-react'
import {itemArt,objectLabel} from '../../shared/shelf.mjs'
import type {Props} from '../players'
import Avatar from '../Avatar'
import type {CloseUp} from '../protocol'
import {play} from '../sound'
import './lens.css'

type View=Pick<Props,'room'>
const stars=(n:number)=>n+(n===1?' star':' stars')

function progress(tiles:CloseUp[]){
  return {
    count:tiles.filter(t=>t.stars!==undefined).length,
    score:tiles.reduce((n,t)=>n+(t.stars??0),0),
    first:tiles.filter(t=>t.stars===3).length,
    total:tiles.length*3,
  }
}

// Give each phone its own place to start. Solved tiles free up the
// remaining suggestions, but a player can always choose any open tile.
function nextSpot(room:Props['room']){
  if(room.me==='host'||room.practice)return
  const active=room.players.filter(p=>p.connected&&!p.left)
  const index=active.findIndex(p=>p.id===room.me)
  if(index<0||active.length<2)return
  const spots=new Map<number,number>()
  const spare:number[]=[]
  room.lens!.tiles.forEach((tile,i)=>{
    if(tile.stars!==undefined)return
    const owner=i%active.length
    if(spots.has(owner))spare.push(i)
    else spots.set(owner,i)
  })
  for(let i=0;i<active.length&&spare.length;i++)if(!spots.has(i))spots.set(i,spare.shift()!)
  return spots.get(index)
}

// Both screens use the same piece of the image, even near its corners.
function crop(tile:CloseUp,full:boolean){
  const size=full?100:[450,260,155][tile.removed.length]
  const offset=(fraction:number)=>Math.max(100-size,Math.min(0,50-fraction*size))+'%'
  return {width:size+'%',height:size+'%',left:offset(tile.center[0]),top:offset(tile.center[1])}
}

function Picture({tile,full,ready}:{tile:CloseUp;full:boolean;ready?:(ok:boolean)=>void}){
  const [failed,error]=useState(false)
  const [attempt,retry]=useState(0)
  const src=itemArt(tile.item)+(attempt?'?retry='+attempt:'')
  const twist=!full&&!failed&&!tile.removed.length?tile.variation:undefined
  const detail=!full&&tile.variation==='shadow'&&tile.removed.length===1
  return <span className={'lens-photo'+(twist?' lens-'+twist:detail?' lens-color-hint':'')}>
    {failed?ready?<button className="secondary" onClick={()=>{error(false);retry(attempt+1)}}>
      <RefreshCw/>Retry image
    </button>:<ImageOff aria-label="Image unavailable"/>:
      <img alt="" src={src} draggable={false} style={crop(tile,full||twist==='shadow')}
        onLoad={()=>ready?.(true)} onError={()=>{error(true);ready?.(false)}}/>}
  </span>
}

function Grid({room,open,suggested,final=false}:View&{open?:(slot:number)=>void;suggested?:number;final?:boolean}){
  const {tiles,last}=room.lens!
  const columns=room.columns??Math.sqrt(tiles.length)
  return <div className="lens-grid" style={{'--count':columns} as CSSProperties}
    role="group" aria-label={final?'All objects':'Close-ups'}>
    {tiles.map((tile,slot)=>{
      const resolved=tile.stars!==undefined
      const full=resolved||final
      const finder=tile.stars?room.players.find(p=>p.id===tile.by):undefined
      const kind=full||tile.removed.length?'':tile.variation==='shadow'?'shadow, ':tile.variation==='turn'?'sideways, ':''
      const label='Close-up '+(slot+1)+', '+(suggested===slot?'suggested, ':'')+kind+(full?objectLabel(tile.item)+', ':'')+(final&&finder?'found by '+finder.name+', ':'')+
        (tile.stars!==undefined?stars(tile.stars):final?'still open':stars(3-tile.removed.length)+' available')
      const classes='lens-tile'+(resolved?tile.stars?' matched':' missed':final?' unfinished':suggested===slot?' suggested':'')
      const contents=<>
        <Picture tile={tile} full={full}/>
        <b className="lens-number">{slot+1}</b>
        {full&&<span className="lens-value">{resolved?<><Star/>{tile.stars}</>:'Open'}</span>}
        {final&&finder&&<span className="lens-finder"><Avatar index={finder.avatar} size={30}/></span>}
        {!final&&last===slot&&<span key={tile.removed.length+'-'+tile.stars} className="lens-flash"/>}
      </>
      return open&&!resolved?
        <button key={slot} className={classes} aria-label={label} data-slot={slot} onClick={()=>open(slot)}>{contents}</button>:
        <div key={slot} className={classes} role="img" aria-label={label} title={full?label:undefined}>{contents}</div>
    })}
  </div>
}

function Overview({room,open}:View&{open?:(slot:number)=>void}){
  const {tiles}=room.lens!
  const {count,score,total}=progress(tiles)
  const suggested=nextSpot(room)
  const varied=tiles.some(t=>t.variation)
  return <div className="lens-overview">
    <header className="lens-intro">
      <h1>{open?'Pick a picture':'Match the objects'}</h1>
      <p className={suggested!==undefined?'lens-suggest':''}>{suggested!==undefined?
        <>Try <strong>#{suggested+1}</strong> or choose any open picture.</>:open?'Tap a picture and find the matching object.':
        varied?'Use your phone to match close-ups, shadows and sideways details.':
          'Pick a picture on your phone, then tap the matching object.'}</p>
      <div className="lens-score" aria-live="polite">
        <strong role="img" aria-label={'Team score, '+score+' of '+total+' stars'}><Star/>{score} <span>/ {total}</span></strong>
        <div className="lens-track" aria-hidden="true"><div style={{width:100*count/tiles.length+'%'}}/></div>
        <span>{count} of {tiles.length} revealed</span>
      </div>
      <p className="lens-help">Match on the first try for 3 stars. A miss costs a star and reveals a clue.</p>
    </header>
    <Grid room={room} open={open} suggested={suggested}/>
  </div>
}

function Rating({value,resolved}:{value:number;resolved:boolean}){
  return <span className="lens-rating" role="img" aria-label={stars(value)+(resolved?' earned':' available')}>
    {[1,2,3].map(n=><Star key={n} className={n>value?'empty':''}/>)}
  </span>
}

type FocusProps=Props&{slot:number;select:(slot?:number)=>void}
function Focus({room,slot,select,action,busy}:FocusProps){
  const {tiles}=room.lens!
  const tile=tiles[slot]
  const misses=tile.removed.length
  const initial=useRef(misses)
  const press=useRef<{pick:number;misses:number}|undefined>(undefined)
  const [checked,record]=useState<number>()
  const [ready,loaded]=useState(false)
  const resolved=tile.stars!==undefined
  const value=tile.stars??3-misses
  const correct=tile.by===room.me
  const updated=misses>initial.current
  const next=tiles.findIndex((t,i)=>i>slot&&t.stars===undefined)
  const another=nextSpot(room)??(next>=0?next:tiles.findIndex(t=>t.stars===undefined))
  const waiting=busy||checked===misses

  function guess(pick:number){
    // If a teammate just zoomed out while the finger was down, let the
    // player see the new clue before spending a star on a different view.
    const seen=press.current
    press.current=undefined
    if(seen?.pick===pick&&seen.misses!==misses)return
    if(waiting||resolved||!ready||tile.removed.includes(pick))return
    action({type:'uncover',round:room.round,slot,pick,misses},ack=>{
      if(!ack.ok)return
      record(misses)
      play(ack.correct?'correct':'wrong')
    })
  }

  const instruction=!misses&&tile.variation==='turn'?'Quarter turn · Which detail matches?':
    !misses&&tile.variation==='shadow'?'Shadow · Match the outline.':
    !updated?'Which object matches?':misses===1&&tile.variation==='shadow'?'Now in color. Take another look.':
    misses===1&&tile.variation==='turn'?'Now upright. Take another look.':checked===misses-1?'Not quite. Try again.':
    'New clue. Take another look.'
  return <div className="lens-focus">
    <header>
      <button className="lens-back" aria-label="Back to board" onClick={()=>select()}><ArrowLeft/>Board</button>
      <h1 tabIndex={-1}>Close-up {slot+1}</h1>
      <Rating value={value} resolved={resolved}/>
    </header>
    <div className={'lens-window'+(resolved?' revealed':'')}>
      <Picture tile={tile} full={resolved} ready={loaded}/>
    </div>
    {resolved?<div className="lens-found">
      <div role="status">
        <h2>{objectLabel(tile.item)}</h2>
        {value?<p><CheckCircle2/>{correct?'You found it!':'A teammate found it!'} +{stars(value)}</p>:
          <p>Three misses. No stars this time.</p>}
      </div>
      <button className="primary" onClick={()=>select(another<0?undefined:another)}>
        {another<0?'Back to board':'Next close-up'}<ArrowRight/>
      </button>
    </div>:<>
      <p className={'lens-instruction'+(updated?' changed':'')} role="status">{instruction}</p>
      <div className="lens-options" role="group" aria-label="Choose the matching object">
        {tile.choices.map((id,pick)=>{
          const removed=tile.removed.includes(pick)
          const remember=()=>{press.current={pick,misses}}
          return <button key={id} className={removed?'ruled-out':''}
            aria-label={objectLabel(id)+(removed?', ruled out':'')} disabled={!ready||waiting||removed}
            onPointerDown={remember} onKeyDown={e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat)remember()}}
            onClick={()=>guess(pick)}>
            <img src={itemArt(id)} alt="" draggable={false}/>
            <span>{objectLabel(id)}</span>
            {removed&&<X aria-hidden="true"/>}
          </button>
        })}
      </div>
    </>}
  </div>
}

function Live(props:Props){
  const {room}=props
  const host=room.me==='host'
  const [slot,select]=useState<number>()
  const stage=useRef<HTMLElement>(null)
  const previous=useRef<number|undefined>(undefined)
  const done=slot!==undefined&&room.lens!.tiles[slot]?.stars!==undefined
  useLayoutEffect(()=>{
    const el=stage.current
    if(!el)return
    if(slot!==undefined){
      el.querySelector<HTMLElement>(done?'.lens-found button':'.lens-focus h1')?.focus({preventScroll:true})
    }else if(previous.current!==undefined){
      const target=el.querySelector<HTMLElement>(`[data-slot="${previous.current}"]`)??el.querySelector<HTMLElement>('[data-slot]')
      target?.focus({preventScroll:true})
    }
    previous.current=slot
  },[slot,done])
  return <section ref={stage} className={'lens-stage'+(host?' lens-tv':' lens-phone')}
    onKeyDown={event=>{if(event.key==='Escape'&&slot!==undefined){event.preventDefault();select(undefined)}}}>
    {slot===undefined?<Overview room={room} open={host?undefined:select}/>:
      <Focus key={slot} slot={slot} select={select} {...props}/>}
  </section>
}

export function LensResult({room}:View){
  const {tiles}=room.lens!
  const {score,total,first,count}=progress(tiles)
  return <section className="lens-result">
    <span><Star/>Under Glass · Team result</span>
    <h1>{score} of {total} stars</h1>
    <p>{count} of {tiles.length} revealed · {first} on the first try</p>
    <Grid room={room} final/>
  </section>
}

export default function Lens(props:Props){
  if(props.room.phase==='reveal'||props.room.phase==='final')return <LensResult room={props.room}/>
  return <Live {...props}/>
}
