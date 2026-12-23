import {useState} from 'react'
import {Check, Luggage, ShoppingCart, Star} from 'lucide-react'
import type {Props} from '../players'
import type {Room} from '../protocol'
import {play} from '../sound'
import './bags.css'

const colours=['Blue','Coral','Yellow']
const stickers=['star','bolt','heart','moon']
const shapes=[
  'M0 -16 L5 -6 16 -5 8 3 10 14 0 9 -10 14 -8 3 -16 -5 -5 -6Z',
  'M2 -15 H13 L4 -3 H11 L-6 15 -3 4 H-12Z',
  'M0 14 C-2 12 -15 4 -15 -5 A8 8 0 0 1 0 -9 A8 8 0 0 1 15 -5 C15 4 2 12 0 14Z',
  'M2 -15 A15 15 0 1 0 15 6 A13 13 0 0 1 2 -15Z',
]
type Bag=NonNullable<Room['bags']>['belt'][number]

function Suitcase({bag:[colour,icon,strap]}:{bag:Bag}){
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
      <path d={shapes[icon-3]} stroke="#212130" fill="#212130" strokeLinejoin="round" strokeWidth="1.5"/>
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

export default function BaggageCheck({room,action,busy}:Props){
  const [tip,hint]=useState<{index:number;kind:'miss'|'ask'|'full'}>()
  const {belt,rule,tags,quota,count,target,misses,stars}=room.bags!
  const playing=!!rule&&stars===undefined
  const mine=tags.filter(id=>id===room.me).length
  const full=mine===quota
  const owners=tags.map(id=>room.players.find(p=>p.id===id))
  const guidance=full?'Cart full. Tap a bag of yours to release it.':'Tap bags that fit your rule. Tap again to release.'
  const owner=tip&&owners[tip.index]
  const message=!playing||!tip?'':tip.kind==='miss'?'Bag '+(tip.index+1)+' doesn’t fit your rule. Try another.':
    tip.kind==='full'&&full?'Cart full. Release one of your bags first.':
    tip.kind==='ask'&&owner&&owner.id!==room.me?'Ask '+owner.name+' to release bag '+(tip.index+1)+'.':''
  const miss=!!message&&tip?.kind==='miss'
  function tag(index:number){
    const owner=owners[index]
    if(owner&&owner.id!==room.me){
      hint({index,kind:'ask'})
      return
    }
    if(!owner&&full){
      hint({index,kind:'full'})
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
  return <section className={'bag-stage'+(playing?' inspecting':'')}>
    <header className="belt-head">
      {playing?<><div><span>Your rule</span><h1>{rule}</h1></div>
        <b className={'cart-count'+(full?' full':'')} role="img" aria-label={'Your cart, '+mine+' of '+quota}>
          {full?<Check/>:<ShoppingCart/>}{mine} / {quota}</b></>:
      stars!==undefined?<><h1>{title}</h1><Stars n={stars}/></>:
      target?<><h1>Fill every cart</h1><b className="cart-count"><Luggage/>{count} / {target}</b></>:
      <h1>Waiting for players</h1>}
    </header>
    <p className={'belt-help'+(miss?' mismatch':'')} role="status">
      {playing?message||guidance:stars!==undefined?
        !target?'No players were connected when the belt closed.':
        count+' of '+target+' bags tagged · '+misses+(misses===1?' miss':' misses')+(short.length?' · Still short: '+short.join(', '):''):
        rule===undefined&&room.me!=='host'?
          room.round<room.total?'You’ll join the next inspection.':'Watch the last inspection.':
          !target?'Waiting for inspectors to reconnect.':'Your rule is on your phone. Tap the bags that fit it. If you need the same bag, ask a friend to release it.'}
    </p>
    <div className="belt-grid">
      {belt.map((bag,i)=>{
        const owner=owners[i]
        const mine=owner?.id===room.me
        const label='Bag '+(i+1)+', '+colours[bag[0]]+', '+stickers[bag[1]-3]+', '+(bag[2]===7?'with strap':'no strap')
        const style='belt-case'+(mine?' mine':owner?' taken':'')+(miss&&tip?.index===i?' invalid':'')
        const content=<><Suitcase bag={bag}/><span className="bag-ticket"><strong>{i+1}</strong>
          {owner&&<b>{mine?'You':owner.name}</b>}{mine&&<Check/>}</span></>
        return playing?<button key={i} className={style} disabled={busy} aria-pressed={mine}
          aria-label={label+(mine?', release':owner?', tagged by '+owner.name:', tag')}
          onClick={()=>tag(i)}>{content}</button>:
          <div key={i} className={style} role="img" aria-label={label+(owner?', tagged by '+owner.name:'')}>{content}</div>
      })}
    </div>
    {playing?<div className="belt-meter">
      <span>Team · {count}/{target}</span><meter value={count} min={0} max={Math.max(1,target)} aria-label="Team progress"/>
      <span>{misses} {misses===1?'miss':'misses'}</span>
    </div>:stars!==undefined&&<p className="belt-score">{room.team!.hits} / {room.team!.total} stars so far</p>}
  </section>
}
