import {useState} from 'react'
import {Check, Link2, MapPin, Send, X} from 'lucide-react'
import {clueLimit,linkClue,linkGuess} from '../../shared/links.mjs'
import type {Props} from '../players'
import type {Room} from '../protocol'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import {Hint} from './controls'
import './links.css'

type Board=NonNullable<Room['links']>
type Line=NonNullable<Board['lines']>[number]

function Pair({places,pair}:{places:string[];pair:string}){
  return <span className="location-pair">
    <span className={'place-'+pair[0]}>{places[Number(pair[0])]}</span>
    <Link2 aria-label="and"/>
    <span className={'place-'+pair[1]}>{places[Number(pair[1])]}</span>
  </span>
}

function WriteLink({room,busy,action}:Props){
  const {places,pair}=room.links!
  const [draft,edit]=useDraft(room)
  const {text,error}=linkClue(draft,places)
  const locked=room.answer!==undefined
  const [sent,mark]=useState('')
  // The message about a clue someone else used fades, so keep the reason here.
  const taken=!!text&&sent===text&&!busy&&!locked
  const send=()=>{if(text&&!busy&&!locked){mark(text);action({type:'answer',value:text,round:room.round},()=>mark(''))}}
  useLastCall(room,locked,send)
  return <div className="link-write">
    <h1>Your secret pair</h1>
    <Pair pair={pair!} places={places}/>
    {locked?<><h2>{room.answer}</h2><Hint label="Clue sent" positive/></>:
      <form onSubmit={e=>{
        e.preventDefault()
        send()
      }}>
        <label htmlFor="connect-clue">What connects both places?</label>
        <div><input id="connect-clue" placeholder="Write a short clue" value={draft} maxLength={clueLimit}
          autoComplete="off" enterKeyHint="send" onChange={e=>edit(e.target.value)}/>
          <button className="primary" aria-label="Send clue" disabled={!text||busy}><Send/></button></div>
        <p aria-live="polite" className={taken||error&&draft.trim()?'link-error':''}>
          {taken?'That clue didn’t go in. Someone may have used it, so try another.':draft.trim()&&error?error:'Leave the place names out.'}<span>{draft.length}/{clueLimit}</span>
        </p>
      </form>}
    <p className="other-places">The other places</p>
    <div className="place-options decoys">{places.map((place,i)=>!pair?.includes(String(i))&&<span key={i}>{place}</span>)}</div>
  </div>
}

function Decode({room,busy,action}:Props){
  const {places,clues=[]}=room.links!
  const [draft,edit]=useDraft(room)
  const locked=room.answer!==undefined
  const picks=String(locked?room.answer:draft).split(',')
  const value=picks.map(pair=>[...pair].sort().join('')).join(',')
  const valid=!!linkGuess(value,clues.length)?.every(Boolean)
  const lock=()=>{if(valid&&!busy&&!locked)action({type:'answer',round:room.round,value})}
  useLastCall(room,locked,()=>{
    const done=clues.map((_,i)=>value.split(',')[i]??'').map(pair=>pair.length===2?pair:'').join(',')
    if(linkGuess(done,clues.length)&&!busy&&!locked)action({type:'answer',round:room.round,value:done})
  })
  function toggle(j:number,i:number){
    const digit=String(i)
    const next=clues.map((_,index)=>picks[index]??'')
    const before=next[j]
    next[j]=before.includes(digit)?before.replace(digit,''):before.slice(-1)+digit
    edit(next.join(','))
  }
  return <div className="link-solve">
    <h1>{locked?'Pairs locked in':'Pick two places per clue'}</h1>
    {clues.map((clue,j)=><div key={j} className="clue-choice" role="group" aria-label={clue}>
      <h2>{clue}</h2>
      {locked?picks[j]?<Pair places={places} pair={picks[j]}/>:<p>No guess</p>:<div className="place-options">
        {places.map((place,i)=>{
          const picked=picks[j]?.includes(String(i))??false
          return <button key={i} className={'place-'+i} aria-pressed={picked} disabled={busy} onClick={()=>toggle(j,i)}>
            <span>{place}</span>{picked&&<Check/>}
          </button>
        })}
      </div>}
    </div>)}
    {!locked?<button className="primary" disabled={!valid||busy}
      onClick={lock}><Link2/>{clues.length===1?'Lock in pair':'Lock in pairs'}</button>:
      null}
  </div>
}

function Report({room}:{room:Room}){
  const {places,lines=[],clues=[]}=room.links!
  const guesses=linkGuess(room.answer,clues.length)
  const mine=lines.filter(l=>l.id===room.me||clues.includes(l.text))
  const names=new Map(room.players.map(p=>[p.id,p.name]))
  function line(item:Line){
    const index=clues.indexOf(item.text)
    const choice=guesses?.[index]
    const personal=room.me===item.id
    const got=choice===item.pair
    return <article key={item.id} className="link-line">
      <div><span>{personal?'Your clue':names.get(item.id)}</span>
        {choice?<b className={got?'hit':'missed'}>{got?<><Check/>+500</>:<><X/>Missed</>}</b>:
        personal&&item.solves>0?<b className="hit"><Check/>+500</b>:
        <b className={item.solves?'hit':undefined}>{item.attempts?item.solves+'/'+item.attempts+' solved'+(item.solves?' · +500':''):'No guesses'}</b>}</div>
      <h2>{item.text}</h2>
      <Pair places={places} pair={item.pair}/>
      {choice&&!got&&<small>You picked {places[Number(choice[0])]} and {places[Number(choice[1])]}.</small>}
    </article>
  }
  const personal=room.me!=='host'&&mine.length>0
  const rest=lines.filter(item=>!mine.includes(item))
  return <div className="link-report">
    <h1>{lines.length?personal?'Your connections':'The connections':'No clues this time'}</h1>
    <div className="link-results">{(personal?mine:lines).map(line)}</div>
    {personal&&!!rest.length&&<details><summary>More clues from the room</summary>
      <div className="link-results">{rest.map(line)}</div></details>}
  </div>
}

export default function LinkPair(props:Props){
  const {room}=props
  const {pair,places,board,clues}=room.links!
  const writing=room.stage==='write'
  return <section className="link-stage">
    {room.phase==='reveal'?<Report room={room}/>:pair?<WriteLink {...props}/>:clues?.length?<Decode {...props}/>:
      <div className="link-board">
        <h1>{writing?'What connects two places?':clues?'Your clue is in play':'Find the pairs'}</h1>
        <p>{writing?'Write a clue on your phone. For example, salt could link a kitchen and a beach.':
          clues?'You sent the only clue. See if someone solves it.':'Match each clue on your phone to two places.'}</p>
        <div className="link-places">{places.map((place,i)=>
          <div key={i} className={'place-'+i}><MapPin/><span>{place}</span></div>)}</div>
        {!!board?.length&&<div className="link-clues">{board.map((clue,i)=><span key={i}><span>{clue}</span></span>)}</div>}
      </div>}
  </section>
}
