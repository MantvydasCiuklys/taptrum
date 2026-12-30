import {useState, type CSSProperties} from 'react'
import {ArrowRight, Check, Lock, Waves} from 'lucide-react'
import {avatarColors} from '../Avatar'
import type {Props} from '../players'
import type {Room} from '../protocol'
import {wakeRide} from '../../shared/wake.mjs'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import './wake.css'

type Race=NonNullable<Room['wake']>
type Move=NonNullable<Race['moves']>[number]

const tip='Stop one space behind a moving boat to sail '+wakeRide+' spaces in total.'

function Ferry(){
  return <svg className="wake-ferry" viewBox="0 0 34 24" fill="currentColor" aria-hidden="true">
    <path d="M8 11V5h6V1h4v4h6l3 6Z"/>
    <path d="M10 8h3m2 0h3m2 0h3" stroke="#122132" strokeWidth="2"/>
    <path d="M2 13h31l-5 6H7Z"/>
    <path d="M2 21q4 2 8 0 4 2 8 0 4 2 8 0 3 2 6 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none"/>
  </svg>
}

function Crossing({stops}:{stops:number[]}){
  return <h1><Ferry/>Ferry at {stops.join(' or ')}</h1>
}

// A boat is 42 units long. The bow tracks the same scale on every lane.
function Boat(){
  return <svg className="wake-boat" viewBox="0 0 54 24" fill="none" aria-hidden="true">
    <g strokeLinecap="round" strokeWidth="1.7" stroke="#92e5ff">
      <path d="M1 7l12 2M5 16l8-1" opacity=".8"/>
      <path d="M7 12h6" opacity=".48"/>
    </g>
    <path d="M12 7h6v10h-6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" fill="#728999"/>
    <path d="M14 4C24 1 42 2 53 12 42 22 24 23 14 20Q11 12 14 4Z" fill="currentColor"/>
    <path d="M14 4C24 1 42 2 53 12 40 5 27 5 14 7Z" fill="white" opacity=".55"/>
    <path d="M14 20C24 23 42 22 53 12 40 18 27 19 14 17Z" fill="#00132a" opacity=".32"/>
    <path d="M20 6Q29 4 36 8L39 12 36 16Q29 20 20 18Q18 12 20 6Z" fill="#102130"/>
    <path d="M31 7L36 8 39 12 36 16 31 17Q35 12 31 7Z" fill="#c1ecff"/>
    <path d="M23 7v10M27 8v8" stroke="currentColor" strokeWidth="2"/>
  </svg>
}

function Course({room}:{room:Room}){
  const {boats,moves,launchAt}=room.wake!
  // Mount a fresh course for the reveal. Rejoining late lands the boat
  // at the correct point in the race instead of replaying the launch.
  const [offset]=useState(()=>launchAt==null?0:launchAt-room.serverNow)
  const showUsed=!moves&&boats.some(boat=>boat.used.length)
  const players=new Map(room.players.map(p=>[p.id,p]))
  const limit=Math.max(7,...(moves?moves.map(m=>m.to):boats.map(b=>b.position)))
  const pct=(position:number)=>100*position/limit+'%'
  const wide=boats.length>6
  const label=<div className="wake-labels" aria-hidden="true">
    <span>Boat</span>
    {moves?<><span>Speed</span><span>Stop</span></>:showUsed&&<span>Used</span>}
    <span/><span>{moves?'End':'Space'}</span>
  </div>
  return <div className={'wake-course'+(wide?' fleet':'')+(moves?' sailed':showUsed?' later':'')}
    style={{'--launch':offset+'ms','--mark':pct(1)} as CSSProperties}>
    {label}
    {wide&&label}
    {boats.map(({id,position,used},index)=>{
      const p=players.get(id)!
      const mine=id===room.me
      const m=moves?.[index]
      const end=m?.to??position
      const name=mine?'You':p.name
      const speedInfo=m?.speed?'Speed '+m.speed+', stop '+m.stop+(m.boost?', plus '+m.boost+' from a wake':'')+'. ':''
      const history=used.length?' Used speeds '+used.join(', ')+'.':''
      const description=name+'. '+(m?speedInfo+'Ended at '+end+'.':'Space '+position+'.'+history)
      return <div role="img" aria-label={description} key={id}
        className={'wake-lane'+(mine?' aboard':'')+(m?.boost?' caught':'')}
        style={{'--hull':avatarColors[p.avatar],'--from':pct(position),'--stop':pct(m?.stop??position),'--to':pct(end)} as CSSProperties}>
        <b title={p.name}>{name}</b>
        {m?<><span className="wake-speed">{m.speed||'–'}{!!m.boost&&<strong>+{m.boost}</strong>}</span><span>{m.stop}</span></>:
          showUsed&&<span className="wake-history">{used.join(' ')||'–'}</span>}
        <div className="wake-lagoon"><div>
          <div className="wake-run"/>
          {!!m?.boost&&<div className="wake-surge"/>}
          <Boat/>
        </div></div>
        <strong>{end}</strong>
      </div>
    })}
  </div>
}

function Recap({room,move}:{room:Room;move?:Move}){
  const {moves=[],ferry}=room.wake!
  const landing=ferry?.at
  const boosts=moves.filter(m=>m.boost).length
  const rival=move?.boost?moves.find(m=>m.speed&&m.stop===move.stop+1):undefined
  const name=room.players.find(p=>p.id===rival?.id)?.name
  // The shared screen explains the first wake by name.
  const named=(id:string)=>room.players.find(p=>p.id===id)?.name
  const lift=moves.find(m=>m.boost)
  const chased=lift&&moves.find(m=>m.speed&&m.stop===lift.stop+1)
  const title=!move?boosts===0?'No wakes this leg':boosts===1?'One boat caught a wake':boosts+' boats caught a wake':
    move.boost?'You caught a wake!':move.speed?'You sailed '+move.speed+(move.speed===1?' space':' spaces'):'You missed this leg'
  const summary=!move?lift?<>{named(lift.id)} stopped right behind {chased?named(chased.id):'the ferry'} and sailed <b>{wakeRide} spaces</b>.</>:tip:
    move.boost?<>{rival?name:'The ferry'} stopped at {move.stop+1}. You stopped at {move.stop} and sailed <b>{move.boost} more</b>.</>:
    move.speed?'No boat moved to '+(move.stop+1)+'. You finished at '+move.to+'.':
    'Your boat stayed at '+move.stop+'.'
  return <header aria-live="polite" aria-atomic="true">
    <h1>{title}</h1>
    <p>{landing!==undefined&&!(move?.boost&&!rival)&&<><span className="wake-arrival"><Ferry/>Ferry at {landing}.</span>{' '}</>}{summary}</p>
  </header>
}

function Helm({room,busy,action}:Props){
  const race=room.wake!
  const [draft,setDraft]=useDraft(room)
  const at=race.boats.find(b=>b.id===room.me)!.position
  const locked=typeof room.answer==='number'
  const speed=locked?Number(room.answer):Number(draft)
  const selected=race.hand?.includes(speed)
  const lock=()=>{if(selected&&!locked&&!busy)action({type:'answer',round:room.round,value:speed})}
  useLastCall(room,locked,lock)
  const stop=at+speed
  const {ferry}=race
  const targets=ferry?.stops.map(n=>n-1).filter(n=>race.hand?.includes(n-at))??[]
  const hint=!ferry?tip:targets.length?
    <>50/50. Stop at <b>{targets.join(' or ')}</b> for a chance to sail {wakeRide} spaces.</>:
    'Ferry out of reach. Stop one space behind a rival to sail '+wakeRide+'.'
  // Forecast from public plays only. A rival may still have the speed
  // needed to make a wake, but its place in their deck stays private.
  const possible=race.boats.some(b=>{
    const needed=stop+1-b.position
    return b.id!==room.me&&needed>0&&needed<=7&&!b.used.includes(needed)
  })
  const forecast=targets.includes(stop)?
    <>If the ferry{possible?' or a rival':''} stops at <b>{stop+1}</b>, you’ll sail {wakeRide} spaces to <b>{at+wakeRide}</b>.</>:
    possible?
    <>If a rival stops at <b>{stop+1}</b>, you’ll sail {wakeRide} spaces to reach <b>{at+wakeRide}</b>.</>:
    <>No rival can stop at {stop+1}. You’ll reach <b>{stop}</b> without a boost.</>
  return locked?<header>
    <h1><Check/><span role="status">Speed locked in</span></h1>
    <p>Speed <b>{speed}</b> stops at <b>{stop}</b>. {forecast}</p>
  </header>:<div className="wake-helm">
    <header>
      {ferry?<Crossing stops={ferry.stops}/>:<h1>Pick your speed</h1>}
      <p>{selected?forecast:hint}</p>
    </header>
    <div className="wake-hand" role="group" aria-label="Available speeds">
      {race.hand!.map(n=><button type="button" key={n} aria-pressed={n===speed}
        aria-label={'Speed '+n+', stop at '+(at+n)+(targets.includes(at+n)?', ferry chance':'')} disabled={busy}
        onClick={()=>setDraft(String(n))}>
        {targets.includes(at+n)&&<Ferry/>}
        <b>{n}</b><span>Stop {at+n}</span>
      </button>)}
    </div>
    <button className="primary" disabled={!selected||busy} onClick={lock}>
      <Lock/>Lock in speed{selected&&' '+speed}
    </button>
  </div>
}

export default function WakeRace(props:Props){
  const {room}=props
  const {moves,ferry}=room.wake!
  const host=room.me==='host'
  return <section className={'wake-race'+(moves?' wake-recap':'')}>
    {moves?<Recap room={room} move={moves.find(m=>m.id===room.me)}/>:
      host?<header>
        {ferry?<><Crossing stops={ferry.stops}/>
          <p>Stop at <b>{ferry.stops.map(n=>n-1).join(' or ')}</b> for a 50/50 chance to sail {wakeRide}. Rivals still count.</p></>:
          <><h1>Choose a speed on your phone</h1><p>{tip}</p></>}
      </header>:<Helm {...props}/>}
    <Course key={moves?'reveal':'play'} room={room}/>
    {host&&!moves&&<p className="wake-tip">{room.round===1?
      <><Waves/>Play 2 behind a 3 <ArrowRight/> sail {wakeRide} spaces</>:
      ferry?'The ferry picks a stop after everyone locks in.':
      'Each speed from 1 to 7 can only be played once.'}</p>}
  </section>
}
