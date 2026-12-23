import {useState} from 'react'
import {Check, EyeOff, Fingerprint, PackageOpen, Plane, ScanSearch, Ship, TrainFront} from 'lucide-react'
import {Modal, ModalTitle} from '../Dialog'
import {Face,type Props} from '../players'
import type {Room} from '../protocol'
import {Hint} from './controls'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import {usePeek} from './usePeek'
import './parcel.css'

const routes=['Air','Rail','Sea']
const marks=[Plane,TrainFront,Ship]
const roles={rogue:'You’re the rogue',inspector:'You’re the inspector',sorter:'You’re a sorter'}
const name=(room:Room,id:string)=>room.players.find(p=>p.id===id)?.name??'Unknown'
const names=(room:Room,ids:string[])=>ids.map(id=>name(room,id)).join(', ')

function PrivateFile({room,close}:{room:Room;close:()=>void}){
  const {file,missing,items}=room.parcel!
  const {role,partner,stealing,clues}=file!
  const voting=room.stage==='accuse'
  const job=role==='rogue'?
    voting?'Steer the vote away from the rogues.':
    stealing?'You steal from the route you pick. Invent an alibi.':'Your partner steals this shift. Give them cover.':
    role==='inspector'?'You see everyone on your route. Check who was there when a parcel vanished.':
    'You spot one other person on your route, if anyone is there. Listen for a story that doesn’t fit.'
  return <Modal className="parcel-file" close={close} pinned>
    <ModalTitle>{partner?'You’re a rogue':roles[role]}</ModalTitle>
    <p>{job}</p>
    {partner&&<p className="parcel-partner">Your partner · {name(room,partner)}</p>}
    {clues.map(({lane,auto,seen},i)=><div key={i} className="parcel-note">
      <strong>{i+1} · {items[i]}</strong>
      <span>Missing on {routes[missing[i]]} · You took {routes[lane]}{auto?' (auto)':''}</span>
      <b>{seen.length?'You saw '+names(room,seen):'You were alone.'}</b>
    </div>)}
    <small>Private · Hides after 15 seconds</small>
    <button className="primary" onClick={close}><EyeOff/>Hide my role</button>
  </Modal>
}

function Reports({room}:{room:Room}){
  const {missing,items}=room.parcel!
  if(!missing.length)return null
  return <><p className="missing-title">Stolen{room.stage==='accuse'?'':' so far'}</p><div className="missing-pieces" role="group" aria-label="Missing parcels">
    {missing.map((route,i)=>{
      const Mark=marks[route]
      return <div key={i}>
        <span><Mark/>{routes[route]}</span>
        <strong>{items[i]}</strong>
      </div>
    })}
  </div></>
}

function Play({room,busy,action}:Props){
  const {file,crew,missing}=room.parcel!
  const [open,show]=usePeek(room.pausedMs,15000)
  const [checked,mark]=useState(false)
  const [draft,pick]=useDraft(room)
  const voting=room.stage==='accuse'
  const first=missing.length===0
  const locked=room.answer!==undefined
  const target=room.players.find(p=>p.id===draft&&crew.includes(p.id)&&p.id!==room.me)
  const choice=draft===''?-1:Number(draft)
  const value=voting?target?.id:routes[choice]?choice:undefined
  const ready=value!==undefined&&(!first||checked)
  function lock(){
    if(busy||locked||!ready)return
    action({type:'answer',round:room.round,stage:room.stage,value})
  }
  useLastCall(room,locked,lock)
  if(!file)return <Hint label={'Roles were dealt while you were away. '+(room.round<room.total?'Join the next case.':'Watch the final case.')}/>
  return <div className="parcel-controls">
    <button className={'secondary parcel-peek'+(first&&!checked?' unread':'')}
      onClick={()=>{show(true);mark(true)}}><Fingerprint/>{first?'Check my role':'Role & clues'}</button>
    {open&&<PrivateFile room={room} close={()=>show(false)}/>}
    {locked?<Hint positive label={voting?'Vote locked in':'Route locked in'}/>:
      <>
        {voting?<div className="parcel-vote">
          {room.players.filter(p=>p.id!==room.me&&crew.includes(p.id)).map(p=>
            <button key={p.id} onClick={()=>pick(p.id)} disabled={busy} aria-pressed={p.id===draft}>
              <Face player={p} small/>{p.id===draft&&<Check/>}
            </button>)}
        </div>:<div className="parcel-routes">
          {marks.map((Mark,i)=><button key={i} aria-pressed={choice===i} disabled={busy} onClick={()=>pick(String(i))}>
            <Mark/>{routes[i]}
          </button>)}
        </div>}
        <button className="primary parcel-lock" disabled={busy||!ready} onClick={lock}>
          {ready&&<Check/>}{voting?target?'Vote for '+target.name:'Vote for a rogue':first&&!checked?'Check your role first':'Lock in route'}
        </button>
      </>}
  </div>
}

function Outcome({room}:{room:Room}){
  const {items,missing,result}=room.parcel!
  const {caught,leaders,rogues,votes,log,inspector}=result!
  const accused=name(room,leaders[0])
  const title=!leaders.length?'No votes':caught?'Caught '+accused+'!':leaders.length>1?'Split vote':accused+' was innocent'
  return <div className="parcel-outcome">
    <strong className="kicker">{!leaders.length?'No points':caught?'Crew wins':rogues.length>1?'Rogues win':'Rogue wins'}</strong>
    <h1>{title}</h1>
    <p>{(rogues.length>1||!caught)&&<>{rogues.length>1?'Rogues':'Rogue'} · {names(room,rogues)}<br/></>}
      Inspector · {name(room,inspector)}</p>
    <div className={'parcel-trail'+(rogues.length===1?' solo':'')}>
      {log.map(({rogue},i)=>{
        const Mark=marks[missing[i]]
        return <div key={i}><span><Mark/>{routes[missing[i]]}</span><b>{items[i]}</b>
          {rogues.length>1&&<strong>{name(room,rogue)}</strong>}</div>
      })}
    </div>
    <details open={room.display||(room.me==='host'&&!room.practice&&matchMedia('(min-width:1000px)').matches)||undefined}>
      <summary><ScanSearch/>Routes & votes</summary>
      <div className="parcel-row"><b>Player</b><span>1</span><span>2</span><span>3</span><b>Votes</b></div>
      {room.players.filter(p=>Object.hasOwn(votes,p.id)).sort((a,b)=>votes[b.id]-votes[a.id]).map(p=>
        <div className="parcel-row" key={p.id}>
          <b title={p.name}>{p.name}</b>
          {log.map(({lanes,rogue,auto},i)=><span key={i} className={rogue===p.id?'stolen':''}>
            {routes[lanes[p.id]]}{auto.includes(p.id)&&'*'}</span>)}
          <strong>{votes[p.id]}</strong>
        </div>)}
      <small>Highlighted routes show the thefts.{log.some(l=>l.auto.length>0)&&' * Route picked automatically.'}</small>
    </details>
  </div>
}

export default function AfterHours(props:Props){
  const {room}=props
  const {count,missing,items,result}=room.parcel!
  const big=room.me==='host'
  const voting=room.stage==='accuse'
  const task=count===1?'1 rogue':'2 rogues'
  const shift=missing.length+1
  return <section className="parcel-case">
    {result?<Outcome room={room}/>:<>
      <div className="parcel-brief">
        <strong className="kicker">{voting?'Final vote':'Shift '+shift+' / 3'} · {task}</strong>
        <h1>{voting?'Who stole the parcels?':'Send the '+(items[shift-1].startsWith('Olympic')?'O':items[shift-1][0].toLowerCase())+items[shift-1].slice(1)}</h1>
        <p>{voting?'Compare clues. Agree on one suspect.':big?'Pick a route on your phone.':missing.length?'Pick a route. Check what went missing.':'Choose your route in secret.'}</p>
        <Reports room={room}/>
      </div>
      {big?<div className="parcel-lead">
        {voting?<ScanSearch/>:<PackageOpen/>}
        <span>{voting?'Who kept turning up on those routes? A tie lets the rogue escape.':
          !missing.length?'The rogue steals from the route they pick. Check your role before you choose.':
          'Compare stories. Ask who else took the '+routes[missing.at(-1)!]+' route.'}</span>
      </div>:<Play {...props}/>}
    </>}
  </section>
}
