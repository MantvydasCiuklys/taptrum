import {startOver} from './startOver'
import {useLayoutEffect,useRef} from 'react'
import {ArrowDown,ArrowRight,ArrowUp,Check,CheckCircle2,ChevronDown,ChevronUp,MessagesSquare,RotateCcw,Smartphone,Sparkles,TrendingUp} from 'lucide-react'
import {itemArt,objectLabel} from '../../shared/shelf.mjs'
import type {Props} from '../players'
import type {Ranking,Review,Room} from '../protocol'
import {useDraft} from './useDraft'
import {fillLast,useLastCall} from './useLastCall'
import './rank.css'

const places=['1st','2nd','3rd','4th']
const steps=['Tap your first choice','Tap your second choice','Tap your third choice','Tap your last choice','Happy with this order?']
const validOrder=(text:string)=>/^[0-3]{0,4}$/.test(text)&&new Set(text).size===text.length

function Art({item}:{item:string}){
  return <img className="rank-art" src={itemArt(item)} alt="" draggable={false}/>
}

function Shift({row}:{row:Ranking}){
  const difference=row.before-row.after
  if(!difference)return null
  const Arrow=difference>0?ArrowUp:ArrowDown
  const description=(difference>0?'Up':'Down')+' from '+places[row.before-1]
  return <span className={'rank-shift '+(difference>0?'rise':'fall')} role="img" aria-label={description} title={description}>
    <Arrow aria-hidden="true"/>{Math.abs(difference)}
  </span>
}

type GridProps={
  items:string[]
  order?:string
  rows?:Ranking[]
  pick?:(key:string)=>void
  busy?:boolean
}

// Keep the tap targets fixed as each position is filled. Only the shared
// result uses the room's sorted rows, which can have tied positions.
function Grid({items,order='',rows,pick,busy}:GridProps){
  const label=pick?'Rank from first choice to last':rows?'Group ranking':'Items to rank'
  return <div className="rank-grid" role="group" aria-label={label}>
    {(rows?.map(row=>row.item)??items).map((item,i)=>{
      const row=rows?.[i]
      const place=row?.after??order.indexOf(String(i))+1
      const mine=row?order.indexOf(String(items.indexOf(item)))+1:0
      const name=objectLabel(item)
      const tile=<>
        {place>0&&<b className="rank-badge">{places[place-1]}</b>}
        {row&&<Shift row={row}/>}
        <Art item={item}/>
        <strong>{name}</strong>
        {row&&mine>0&&<small className={'rank-own'+(mine===place?' same':'')}>You: {places[mine-1]}</small>}
      </>
      return pick?<button key={item} className="rank-tile" disabled={busy} aria-pressed={!!place}
        aria-label={name+(place?', '+places[place-1]+', tap to remove':'')}
        onClick={()=>pick(String(i))}>{tile}</button>:
        <div key={item} className={'rank-tile'+(place===1?' top-pick':'')}>{tile}</div>
    })}
  </div>
}

function FirstVote({room,busy,action}:Props){
  const [draft,save]=useDraft(room)
  const order=validOrder(draft)?draft:''
  const full=order.length===4
  const lock=()=>{if(full&&!busy)action({type:'answer',round:room.round,value:order})}
  useLastCall(room,false,()=>{
    const whole=fillLast(order)
    if(whole.length===4&&!busy)action({type:'answer',round:room.round,value:whole})
  })
  function pick(key:string){
    save(order.includes(key)?order.replace(key,''):order+key)
  }
  return <>
    <p className="rank-guide" role="status">{steps[order.length]}</p>
    <Grid items={room.review!.items} order={order} pick={pick} busy={busy}/>
    <div className="rank-actions">
      <button className="secondary" disabled={busy||!order} onClick={e=>{save('');startOver(e)}}><RotateCcw/>Reset</button>
      <button className="primary" disabled={busy||!full}
        onClick={lock}>
        {full?<>Lock in order<Check/></>:order.length+' of 4 ranked'}
      </button>
    </div>
  </>
}

function Debate({review:{items,focus,counts}}:{review:Review}){
  if(focus===undefined||!counts)return null
  const item=items[focus]
  const total=counts.reduce((sum,n)=>sum+n,0)
  return <div className="rank-debate">
    <div className="rank-subject"><Art item={item}/><strong>{objectLabel(item)}</strong></div>
    <div className="rank-votes">
      <strong>First rankings</strong>
      {counts.map((n,i)=>
        <div key={i}>
          <span>{places[i]}</span>
          <span className="rank-track" aria-hidden="true"><i style={{width:n/Math.max(1,total)*100+'%'}}/></span>
          <b>{n}</b>
        </div>
      )}
    </div>
  </div>
}

type OrderProps={items:string[];order:string;busy?:boolean;edit?:(value:string)=>void}

function Order({items,order,busy,edit}:OrderProps){
  const list=useRef<HTMLOListElement>(null)
  const offsets=useRef(new Map<string,number>())
  // Move the items themselves, so the eye can follow both sides of a swap.
  useLayoutEffect(()=>{
    if(!list.current||!edit||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
    for(const row of list.current.querySelectorAll<HTMLLIElement>('li')){
      const key=row.dataset.item!
      const top=row.offsetTop
      const delta=(offsets.current.get(key)??top)-top
      offsets.current.set(key,top)
      if(delta)row.querySelector('.rank-entry')?.animate?.([{transform:'translateY('+delta+'px)'},{transform:'none'}],
        {duration:175,easing:'ease-out'})
    }
  },[order,edit])
  function swap(i:number,j:number){
    if(!edit||busy||j<0||j>=order.length)return
    const next=[...order]
    next[i]=order[j]
    next[j]=order[i]
    edit(next.join(''))
  }
  return <ol ref={list} className="rank-list" aria-label="Your order" aria-live="polite">
    {[...order].map((key,i)=>{
      const item=items[Number(key)]
      const name=objectLabel(item)
      return <li key={key} data-item={key}>
        <b>{places[i]}</b>
        <span className="rank-entry"><Art item={item}/><strong>{name}</strong></span>
        {edit&&<>
          <button aria-label={'Move '+name+' up'} aria-disabled={busy||i===0} disabled={busy}
            onClick={()=>swap(i,i-1)}><ChevronUp/></button>
          <button aria-label={'Move '+name+' down'} aria-disabled={busy||i===3} disabled={busy}
            onClick={()=>swap(i,i+1)}><ChevronDown/></button>
        </>}
      </li>
    })}
  </ol>
}

function Revise({room,busy,action}:Props){
  const [draft,save]=useDraft(room)
  const {items,previous}=room.review!
  const order=draft.length===4&&validOrder(draft)?draft:previous
  const changed=order!==previous
  const lock=()=>{if(order&&!busy)action({type:'answer',round:room.round,value:order})}
  useLastCall(room,!changed,lock)
  if(!previous||!order)return null
  return <>
    <div className="rank-revise">
      <strong>{changed?'Your new order':'Your first order'}</strong>
      <button disabled={busy||!changed} onClick={e=>{save('');startOver(e)}}><RotateCcw/>Reset</button>
    </div>
    <Order items={items} order={order} busy={busy} edit={save}/>
    <div className="rank-actions">
      <button className="primary" disabled={busy}
        onClick={lock}>
        {changed?'Lock in changes':'Keep my order'}<Check/>
      </button>
    </div>
  </>
}

function Reveal({own,review:{ballots,rows,agreed,changed=0,items}}:{own:string;review:Review}){
  if(!ballots||!rows?.length)return <>
    <p className="rank-guide">No rankings this round</p>
    <Grid items={items}/>
  </>
  return <>
    <p className="rank-guide">{agreed?<><Sparkles/>Unanimous ranking!</>:'Group ranking'}</p>
    <Grid rows={rows} items={items} order={own}/>
    <p className="rank-summary" role="status">
      {!changed?'No one changed their mind':changed+' of '+ballots+' changed their '+(changed===1?'mind':'minds')}
    </p>
  </>
}

export function RankResult({room}:{room:Room}){
  const {changed,ballots,agreed,best}=room.recap!
  return <section className="rank-result">
    <MessagesSquare className="trophy"/>
    <h1>{ballots&&!changed?agreed===room.total?'You agreed on everything':'Nobody budged':changed+' '+(changed===1?'change':'changes')+' of mind'}</h1>
    <p>{ballots&&!changed?ballots+(ballots===1?' ranking':' rankings')+', not one changed':ballots?Math.round(changed/ballots*100)+'% of '+ballots+' '+(ballots===1?'ranking':'rankings')+' changed':'No rankings submitted'}
      {' · '}{agreed} unanimous {agreed===1?'round':'rounds'}</p>
    {best&&<div className="rank-best">
      <Art item={best.item}/>
      <div>
        <span><TrendingUp/>Biggest jump</span>
        <h2>{objectLabel(best.item)}</h2>
        <p>{places[best.before-1]}<ArrowRight aria-label="to"/><b>{places[best.after-1]}</b></p>
      </div>
    </div>}
  </section>
}

export default function Rank(props:Props){
  const {room}=props
  const {review}=room
  if(!review)return null
  const revise=room.stage==='revise'
  const host=room.me==='host'
  const eligible=!host&&(!revise||!!review.previous)&&!room.players.some(p=>p.id===room.me&&p.eligible===false)
  const submitted=typeof room.answer==='string'?room.answer:''
  return <section className="rank-stage">
    <h1>{room.prompt}</h1>
    {room.phase==='reveal'?<Reveal review={review} own={host?'':submitted||review.previous||''}/>:<>
      {revise&&<>
        <p className="rank-guide"><MessagesSquare/>Make a case for or against it.</p>
        <Debate review={review}/>
      </>}
      {!eligible?revise?
        <p className="rank-summary">{host?'Keep or change your order on your phone.':'You can join the debate without a ranking.'}</p>:
        <>
          <p className="rank-guide"><Smartphone/>Rank on your phone, first choice to last.</p>
          <Grid items={review.items}/>
        </>:
        submitted?<>
          <p className="rank-locked" role="status"><CheckCircle2/>Order locked in</p>
          <Order items={review.items} order={submitted}/>
        </>:revise?<Revise {...props}/>:<FirstVote {...props}/>}
    </>}
  </section>
}
