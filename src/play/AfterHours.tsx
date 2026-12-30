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
const perks={
  witnesses:{label:'Witnesses',short:'See up to 2 here',full:'Spot up to two others on this route.'},
  headcount:{label:'Headcount',short:'Count all here',full:'Count everyone here, including you.'},
  lookout:{label:'Lookout',short:'Spot 1 elsewhere',full:'Spot someone on another route, if any.'},
}
const roles={rogue:'You’re the rogue',inspector:'You’re the inspector',sorter:'You’re a sorter'}
const name=(room:Room,id:string)=>room.players.find(p=>p.id===id)?.name??'Unknown'
const names=(room:Room,ids:string[])=>ids.map(id=>name(room,id)).join(', ')

function Route({index,perk,full}:{index:number;perk?:keyof typeof perks;full?:boolean}){
  const Mark=marks[index]
  const clue=perk&&perks[perk]
  return <>
    <span><Mark aria-hidden="true"/>{routes[index]}</span>
    {clue&&<><b>{clue.label}</b><small>{full?clue.full:clue.short}</small></>}
  </>
}

function duty(room:Room){
  const {role,partner,stealing}=room.parcel!.file!
  const voting=room.stage==='accuse'
  if(role==='rogue'){
    if(voting)return partner?'Steer the vote away from the rogues.':'Steer the vote away from yourself.'
    return stealing?'You steal from the route you pick. Invent an alibi.':'Your partner steals this shift. Give them cover.'
  }
  if(voting)return 'Compare these notes with the crew.'
  if(role==='inspector')return 'You see everyone on your route. Check who was there when a parcel vanished.'
  return 'Look for one companion on your route. The route’s perk can reveal more.'
}

function PrivateFile({room,close}:{room:Room;close:()=>void}){
  const {file,missing,items}=room.parcel!
  const {role,partner,clues}=file!
  return <Modal className="parcel-file" close={close} pinned>
    <ModalTitle>{partner?'You’re a rogue':roles[role]}</ModalTitle>
    <p>{duty(room)}</p>
    {partner&&<p className="parcel-partner">Your partner · {name(room,partner)}</p>}
    {clues.map(({lane,auto,seen,count,lookout},i)=><div key={i} className="parcel-note">
      <strong>{i+1} · {items[i]}</strong>
      <span>Missing on {routes[missing[i]]} · You took {routes[lane]}{auto?' (auto)':''}</span>
      <b>{seen.length?'You saw '+names(room,seen):'You were alone.'}</b>
      {count!==undefined&&<span>Headcount · {count} including you</span>}
      {lookout!==undefined&&<span>Lookout · {lookout?name(room,lookout.id)+' took '+routes[lookout.lane]:'No one took another route.'}</span>}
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
  const {file,crew,missing,perks}=room.parcel!
  const [open,show]=usePeek(room.pausedMs,15000)
  const [checked,mark]=useState(false)
  const [draft,pick]=useDraft(room)
  const voting=room.stage==='accuse'
  const first=missing.length===0
  const locked=room.answer!==undefined
  const suspects=room.players.filter(p=>p.id!==room.me&&crew.includes(p.id))
  const target=suspects.find(p=>p.id===draft)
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
        {voting?<div className={'parcel-vote'+(suspects.some(p=>/\S{10}/.test(p.name))?' wide-names':'')}>
          {suspects.map(p=>
            <button key={p.id} onClick={()=>pick(p.id)} disabled={busy} aria-pressed={p.id===draft} aria-label={p.name}>
              <Face player={p} small/>{p.id===draft&&<Check/>}
            </button>)}
        </div>:<div className="parcel-routes">
          {routes.map((route,i)=><button key={route} aria-pressed={choice===i} disabled={busy} onClick={()=>pick(String(i))}>
            <Route index={i} perk={perks?.[i]}/>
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

function PublicGuide({room}:{room:Room}){
  const {count,perks}=room.parcel!
  if(room.stage==='accuse')return <div className="parcel-lead">
    <ScanSearch/>
    <span>Who kept turning up on those routes? A tie favors the {count===1?'rogue.':'rogues.'}</span>
  </div>
  if(!perks)return <div className="parcel-lead"><PackageOpen/>Choose a route on your phone.</div>
  return <div className="parcel-guide">
    {perks.map((perk,i)=><div key={i}><Route index={i} perk={perk} full/></div>)}
  </div>
}

export default function AfterHours(props:Props){
  const {room}=props
  const {count,missing,items,result}=room.parcel!
  if(result)return <section className="parcel-case"><Outcome room={room}/></section>
  const big=room.me==='host'
  const voting=room.stage==='accuse'
  const task=count===1?'1 rogue':'2 rogues'
  const shift=missing.length+1
  const item=items[shift-1]??''
  const label=item.startsWith('Olympic')?item:item.replace(/^./,c=>c.toLowerCase())
  const guide=big?
    ['A rogue steals on their own route. Check your role on your phone.','The route perks rotate each shift. Choose on your phone.']:
    ['Pick a route for a private clue.','Check your clues, then pick a route.']
  return <section className="parcel-case">
    <div className="parcel-brief">
      <strong className="kicker">{voting?'Final vote':'Shift '+shift+' / 3'} · {task}</strong>
      <h1>{voting?'Who stole the parcels?':'Send the '+label}</h1>
      <p>{voting?'Compare clues. Agree on one suspect.':guide[missing.length?1:0]}</p>
      <Reports room={room}/>
    </div>
    {big?<PublicGuide room={room}/>:<Play key={[room.gameInstance,room.round,room.stage].join('.')} {...props}/>}
  </section>
}
