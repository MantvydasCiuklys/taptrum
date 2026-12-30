import {useState} from 'react'
import {ArrowLeftRight,Check,Luggage,ShoppingCart,Star,X} from 'lucide-react'
import type {Props} from '../players'
import Avatar from '../Avatar'
import type {Room} from '../protocol'
import {play} from '../sound'
import {luggageColours as colours,stickerSets} from '../../shared/bags.mjs'
import {useVisibleAction} from './controls'
import './bags.css'

const shapes:Record<string,string>={
  Star:'M0 -16 L5 -6 16 -5 8 3 10 14 0 9 -10 14 -8 3 -16 -5 -5 -6Z',
  Bolt:'M2 -15 H13 L4 -3 H11 L-6 15 -3 4 H-12Z',
  Heart:'M0 14 C-2 12 -15 4 -15 -5 A8 8 0 0 1 0 -9 A8 8 0 0 1 15 -5 C15 4 2 12 0 14Z',
  Moon:'M2 -15 A15 15 0 1 0 15 6 A13 13 0 0 1 2 -15Z',
  Crown:'M-15 -8 -7 0 0 -12 7 0 15 -8 11 10 -11 10Z',
  Flag:'M-10 15 V-13 H11 L6 -5 11 3 H-7 V15Z',
  Drop:'M0 -16 Q-11 -2 -11 4 A11 11 0 0 0 11 4 Q11 -2 0 -16Z',
  Plus:'M-5 -15 H5 V-5 H15 V5 H5 V15 H-5 V5 H-15 V-5 H-5Z',
  Tree:'M0 -16 -10 -2 H-5 L-13 9 H-3 V15 H3 V9 H13 L5 -2 H10Z',
  Gem:'M-9 -10 H9 L16 -2 0 14 -16 -2Z M-9 -4 H9 L6 -7 H-6Z',
  Arrow:'M-15 -4 H0 V-13 L15 0 0 13 V4 H-15Z',
  Fish:'M-8 0 -15 -9 V9 L-8 0 Q3 -17 16 0 Q3 17 -8 0Z M4 0 A3 3 0 1 1 10 0 A3 3 0 1 1 4 0',
  Sun:'M0 -16 4 -8 12 -12 9 -4 17 0 9 4 12 12 4 8 0 16 -4 8 -12 12 -9 4 -17 0 -9 -4 -12 -12 -4 -8Z M-6 0 A6 6 0 1 1 6 0 A6 6 0 1 1 -6 0',
  Key:'M0 4 A9 9 0 1 1 4 0 L-8 12 H-13 V6 H-9 V3Z M3 -5 A3 3 0 1 1 9 -5 A3 3 0 1 1 3 -5',
  Cat:'M-12 -12 -5 -7 Q0 -9 5 -7 L12 -12 V2 Q11 12 0 12 Q-11 12 -12 2Z M-8 -1 H-3 V4 H-8Z M3 -1 H8 V4 H3Z',
  Cloud:'M-10 9 A6 6 0 0 1 -10 -3 A10 10 0 0 1 10 -4 A6.5 6.5 0 0 1 10 9Z',
  Leaf:'M13 -13 Q-16 -13 -9 6 L-14 11 -11 14 -6 9 Q13 16 13 -13Z M-6 4 L5 -6 7 -4 -3 7Z',
  Plane:'M0 -16 Q3 -16 3 -6 L16 1 V5 L3 2 V9 L8 13 V15 L0 13 -8 15 V13 L-3 9 V2 L-16 5 V1 L-3 -6 Q-3 -16 0 -16Z',
  Bell:'M-13 8 Q-9 5 -9 -3 A9 9 0 1 1 9 -3 Q9 5 13 8Z M-4 11 A4 4 0 0 0 4 11Z',
  Cup:'M-12 -9 H10 V-7 H13 Q20 2 9 5 Q8 12 -1 12 Q-12 12 -12 1Z M9 -3 V2 Q15 1 12 -3Z',
}
type Bag=NonNullable<Room['bags']>['belt'][number]

function Suitcase({bag:[colour,,strap],sticker}:{bag:Bag;sticker:string}){
  return <svg className={'suitcase shell-'+colour} viewBox="0 0 104 92" aria-hidden="true">
    <g stroke="#b8b7c6" strokeWidth="5" fill="none">
      <path d="M34 15V9Q34 5 38 5H66Q70 5 70 9V15"/>
      <path d="M40 5H64" stroke="#686977" strokeWidth="8" strokeLinecap="round"/>
    </g>
    <rect x="17" y="75" width="15" height="15" rx="5" fill="#777887"/>
    <rect x="72" y="75" width="15" height="15" rx="5" fill="#777887"/>
    <rect x="3" y="14" width="98" height="70" rx="14" fill="var(--shadow-shell)"/>
    <rect x="4" y="13" width="96" height="66" rx="13" fill="currentColor" stroke="var(--rim)" strokeWidth="2"/>
    <path d="M14 22Q16 19 22 19H82" stroke="white" opacity=".44" strokeWidth="3" strokeLinecap="round" fill="none"/>
    <path d="M15 30V66M26 30V66M37 30V66M48 30V66M59 30V66M70 30V66M81 30V66M91 30V66" stroke="#201a2c" strokeWidth="4" strokeLinecap="round" opacity=".14"/>
    {strap===7&&<>
      <rect x="16" y="11" width="16" height="74" rx="3" fill="#232332"/>
      <rect x="13" y="34" width="22" height="18" rx="4" stroke="#f4f4f8" strokeWidth="3" fill="#373742"/>
      <path d="M15 43H23" stroke="white" strokeWidth="3.8" strokeLinecap="round"/>
    </>}
    <g transform="translate(63,39)">
      <circle r="20" fill="#fffcf4" stroke="#24202c" strokeOpacity=".2" strokeWidth="1.5"/>
      <path d={shapes[sticker]} fillRule="evenodd" stroke="#212130" fill="#212130" strokeLinejoin="round" strokeWidth="1.5"/>
    </g>
    <text x="63" y="74" fill="#141425" fontSize="16" fontWeight="850" textAnchor="middle">{colours[colour]}</text>
  </svg>
}

function Stars({n}:{n:number}){
  return <span className="belt-stars" role="img" aria-label={n+' out of 3 stars'}>{[1,2,3].map(i=>
    <Star key={i} className={n>=i?'earned':''} fill="currentColor"/>)}</span>
}

export function BagsResult({room}:{room:Room}){
  const {hits,total,perfect}=room.team!
  return <section className="bags-result">
    <Luggage/>
    <h1>{hits===total?'A perfect run!':hits+' of '+total+' stars'}</h1>
    <p>{perfect} of {room.total} perfect {room.total===1?'round':'rounds'}</p>
  </section>
}

function FinishPlan({room}:{room:Room}){
  const {moves,tags}=room.bags!
  if(!moves?.length)return null
  const name=(id:string)=>room.players.find(p=>p.id===id)?.name??'a teammate'
  const free=moves.filter(({slot})=>!tags[slot]).map(({slot})=>'#'+(slot+1))
  const changes=moves.filter(({slot})=>tags[slot]).sort((a,b)=>Number(a.to===room.me)-Number(b.to===room.me))
  return <div className="bag-plan">
    <strong>One way to finish your cart</strong>
    <ul>
      {changes.map(({slot,to})=><li key={slot}>{to===room.me?
        'Get #'+(slot+1)+' from '+name(tags[slot]!) :to?
        'Pass #'+(slot+1)+' to '+name(to):'Release #'+(slot+1)}</li>)}
      {!!free.length&&<li>Tag {free.join(', ')}</li>}
    </ul>
  </div>
}

export default function BaggageCheck({room,action,busy}:Props){
  const [tip,hint]=useState<{index:number;kind:'miss'|'ask'|'full';to?:string}>()
  const {belt,rule,tags,quota,count,target,misses,stars,request}=room.bags!
  const stickers=stickerSets[room.bags!.set??0]??stickerSets[0]
  const playing=!!rule&&stars===undefined
  const mine=tags.filter(id=>id===room.me).length
  const full=mine===quota
  const owners=tags.map(id=>room.players.find(p=>p.id===id))
  const guidance=full?'Cart full. Tap your bag to release it.':room.practice?'Tap bags that fit. Tap again to release.':
    'Tag bags that fit. Tap a teammate’s bag to ask for it.'
  const owner=tip&&owners[tip.index]
  const asking=tip?.kind==='ask'&&owner&&owner.id===tip.to&&!full&&!request&&!room.practice
  const incoming=request?.to===room.me
  const partner=request&&room.players.find(p=>p.id===(incoming?request.from:request.to))
  const tradeBar=useVisibleAction<HTMLDivElement>(!!asking||!!request)
  const message=!playing||!tip?'':tip.kind==='miss'?'Bag '+(tip.index+1)+' doesn’t fit your rule. Try another.':
    tip.kind==='full'&&full?'Cart full. Release one of your bags first.':
    tip.kind==='ask'&&owner&&room.practice?'In a live round, you can ask '+owner.name+' for this bag.':''
  const miss=!!message&&tip?.kind==='miss'
  function ask(){
    if(!owner||!tip||!asking)return
    hint(undefined)
    action({type:'tagBag',round:room.round,slot:tip.index,ask:owner.id})
  }
  function respond(reply:'give'|'keep'|'cancel'){
    if(!request)return
    hint(undefined)
    action({type:'tagBag',round:room.round,slot:request.slot,reply,request:request.id})
  }
  function tag(index:number){
    const owner=owners[index]
    if(request?.slot===index){
      tradeBar.current?.scrollIntoView({block:'nearest'})
      tradeBar.current?.focus({preventScroll:true})
      return
    }
    if(full&&owner?.id!==room.me){
      hint({index,kind:'full'})
      return
    }
    if(owner&&owner.id!==room.me){
      if(!request)hint({index,kind:'ask',to:owner.id})
      return
    }
    hint(undefined)
    action({type:'tagBag',round:room.round,slot:index,take:!owner},ack=>{
      if(ack.correct===false){
        hint({index,kind:'miss'})
        play('wrong')
      }else if(ack.correct)play('ready')
    })
  }
  const short=stars===1?room.players.filter(p=>p.connected&&p.eligible!==false&&owners.filter(o=>o?.id===p.id).length<quota).map(p=>p.name):[]
  const title=!target?'Belt closed':stars===3?'Perfect inspection!':stars===2?'Every cart is full!':stars===1?target-count===1?'So close! One bag short':(target-count)+' bags short':'Try another belt'
  return <section className={'bag-stage'+(playing?' inspecting':stars!==undefined?' closed':'')}>
    <header className="belt-head">
      {playing?<><div><span>Your rule</span><h1>{rule}</h1></div>
        <b className={'cart-count'+(full?' full':'')} role="img" aria-label={'Your cart, '+mine+' of '+quota}>
          {full?<Check/>:<ShoppingCart/>}{mine} / {quota}</b></>:
      stars!==undefined?<><h1>{title}</h1><Stars n={stars}/></>:
      target?<><h1>Fill every cart</h1><b className="cart-count"><Luggage/>{count} / {target}</b></>:
      <h1>Waiting for players</h1>}
    </header>
    {playing&&(request||asking)?<div className="bag-trade" ref={tradeBar} tabIndex={-1}>
      {request?<><p role="status">{incoming?
        partner?.name+' wants bag '+(request.slot+1)+'.':
        'Asked '+partner?.name+' for bag '+(request.slot+1)+'.'}</p>
        {incoming?<><button className="secondary" disabled={busy} onClick={()=>respond('keep')}>Keep</button>
          <button className="primary" disabled={busy} onClick={()=>respond('give')}>Give #{request.slot+1}</button></>:
          <button className="secondary" disabled={busy} onClick={()=>respond('cancel')}>Cancel</button>}
      </>:asking&&<>
        <p role="status">Ask {owner.name} for bag {tip.index+1}?</p>
        <button className="secondary dismiss" disabled={busy} aria-label="Dismiss request" onClick={()=>hint(undefined)}><X/></button>
        <button className="primary" disabled={busy} onClick={ask}>Ask</button>
      </>}
    </div>:<p className={'belt-help'+(miss?' mismatch':'')} role="status">
      {playing?message||guidance:stars!==undefined?
        !target?'No players were connected when the belt closed.':
        count+' of '+target+' bags tagged · '+misses+(misses===1?' miss':' misses')+(short.length?' · Still short: '+short.join(', '):''):
        rule===undefined&&room.me!=='host'?
          room.round<room.total?'You’ll join the next inspection.':'Watch the last inspection.':
          !target?'Waiting for inspectors to reconnect.':'Follow the rule on your phone. Tap a teammate’s bag to ask them for it.'}
    </p>}
    <div className="belt-grid">
      {belt.map((bag,i)=>{
        const owner=owners[i]
        const mine=owner?.id===room.me
        const sticker=stickers[bag[1]-3]
        const label='Bag '+(i+1)+', '+colours[bag[0]]+', '+sticker.toLowerCase()+', '+(bag[2]===7?'with strap':'no strap')
        const exchanging=request?.slot===i||asking&&tip.index===i
        const style='belt-case'+(mine?' mine':owner?' taken':'')+(miss&&tip?.index===i?' invalid':'')+(exchanging?' trading':'')
        const content=<><Suitcase bag={bag} sticker={sticker}/><span className="bag-ticket"><strong>{i+1}</strong>
          {owner&&<><b title={owner.name}>{mine?'You':owner.name}</b>
            {!mine&&!exchanging&&<Avatar index={owner.avatar} size={20}/>}</>}
          {exchanging?<ArrowLeftRight/>:mine&&<Check/>}</span></>
        return playing?<button key={i} className={style} disabled={busy} aria-pressed={mine}
          aria-label={label+(request?.slot===i?', view request':mine?', release':owner?', tagged by '+owner.name+(full||room.practice?'':', ask for bag'):', tag')}
          onClick={()=>tag(i)}>{content}</button>:
          <div key={i} className={style} role="img" aria-label={label+(owner?', tagged by '+owner.name:'')}>{content}</div>
      })}
    </div>
    {stars!==undefined&&<FinishPlan room={room}/>}
    {playing?<div className="belt-meter">
      <span>Team · {count}/{target}</span><meter value={count} min={0} max={Math.max(1,target)} aria-label="Team progress"/>
      <span>{misses} {misses===1?'miss':'misses'}</span>
    </div>:stars!==undefined&&<p className="belt-score">{room.team!.hits} / {room.team!.total} stars so far</p>}
  </section>
}
