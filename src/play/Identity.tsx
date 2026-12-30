import {useEffect, useState} from 'react'
import {CheckCircle2, Lightbulb, Trophy} from 'lucide-react'
import {clueOffer, unaidedBonus} from '../../shared/hints.mjs'
import {Face,type Props} from '../players'
import {duration} from './round'
import {GuessForm, Prompt} from './controls'
import './identity.css'

export default function Identity(props:Props){
  const {room}=props
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const solved=room.players.find(p=>p.id===room.me)?.answered
  const clues=room.clues??[]
  const count=room.clueCount??clues.length
  const originalTime=(room.pausedMs??room.endAt-room.serverNow)-room.extensions*30000
  const [remaining,setRemaining]=useState(originalTime)
  useEffect(()=>{
    if(reveal||host||room.pausedMs||solved||room.accuracyOnly||clues.length>=count)return
    const deadline=Date.now()+originalTime
    setRemaining(originalTime)
    const handle=window.setInterval(()=>setRemaining(deadline-Date.now()),250)
    return ()=>window.clearInterval(handle)
  },[host,reveal,room.endAt,room.pausedMs,solved,room.accuracyOnly,originalTime,clues.length>=count])
  const {cost,wait}=clueOffer(duration(room)*1000,remaining,clues.length,room.accuracyOnly)
  const first=room.players.find(p=>p.id===room.first)
  if(host||reveal) return <>
    <Prompt title={reveal?host?'Mystery identities revealed':'You were '+room.identities?.[room.me]:'Guess your identity'} caption={reveal?'Round complete':room.topics?.length===1?room.topics[0]:room.accuracyOnly?'Accuracy only':'Race to solve'}/>
    {!reveal&&<p className="lead">Ask yes-or-no questions out loud. Guess your name on your phone. {!room.accuracyOnly?'Solve without opening a clue for +'+unaidedBonus+'.':'Open clues whenever you like.'}</p>}
    {first&&<div className="first-place"><Trophy/>{first.name} guessed first <span>+300</span></div>}
    {reveal&&!host&&!!room.clueSpent&&solved&&<p className="clue-summary">Early clues · −{room.clueSpent} points</p>}
    <div className="identity-list">
      {room.players.filter(p=>!p.left).map(p=><div key={p.id}>
        <Face player={p} small/>
        {reveal?<b>{room.identities?.[p.id]}{room.unaided?.includes(p.id)&&<small>No clues +{unaidedBonus}</small>}</b>:p.answered?<CheckCircle2/>:<span>Guessing</span>}
      </div>)}
    </div>
  </>
  return <>
    <Prompt title="Who am I?" caption={room.category}/>
    {!clues.length&&!solved&&<p className="clue-intro">Ask a friend a yes-or-no question. Try “Am I real?” or “Am I alive?”</p>}
    <div className="clue-list">
      {clues.map((text,index)=><div key={index}><b>{index+1}</b>{text}</div>)}
      {!solved&&clues.length<count&&<button className="clue-offer secondary" disabled={props.busy||!!room.pausedMs}
        onClick={()=>props.action({type:'openClue',round:room.round,index:clues.length,cost})}>
        <Lightbulb/><strong>Clue {clues.length+1} of {count}</strong>
        <span>{cost?'−'+cost+' points':'Free'}{wait>0&&<small>Free in {wait}s</small>}</span>
      </button>}
    </div>
    {!room.accuracyOnly&&!clues.length&&<p className="clue-bonus">{solved?'No clues · +'+unaidedBonus:'Solve without clues for +'+unaidedBonus+' extra'}</p>}
    {!!room.clueSpent&&<p className="clue-summary">Early clues · −{room.clueSpent} from a correct guess</p>}
    <GuessForm {...props} names/>
    {clues.length>0&&!solved&&<p className="phone-help">Ask a yes-or-no question out loud for help.</p>}
    <details className="identity-details">
      <summary>See everyone else’s identities</summary>
      <div className="identity-list">{room.players.filter(p=>!p.left&&p.id!==room.me).map(p=><div key={p.id}>
        <Face player={p} small/><b>{room.identities?.[p.id]}</b>
      </div>)}</div>
    </details>
  </>
}
