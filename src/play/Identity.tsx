import {useEffect, useState} from 'react'
import {CheckCircle2, LockKeyhole, Trophy} from 'lucide-react'
import {Face,type Props} from '../players'
import {duration} from './round'
import {GuessForm, Prompt} from './controls'

export default function Identity(props:Props){
  const {room}=props
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const originalTime=(room.pausedMs??room.endAt-room.serverNow)-room.extensions*30000
  const [remaining,setRemaining]=useState(originalTime)
  useEffect(()=>{
    if(reveal||host||room.pausedMs)return
    const deadline=Date.now()+originalTime
    setRemaining(originalTime)
    const handle=window.setInterval(()=>setRemaining(deadline-Date.now()),400)
    return ()=>window.clearInterval(handle)
  },[host,reveal,room.endAt])
  const cadence=duration(room)*250
  const clues = Math.max(1,Math.min(4,4-Math.floor((remaining-1)/cadence)))
  const next = Math.max(1,Math.ceil((remaining-(4-clues)*cadence)/1000))
  const first=room.players.find(p=>p.id===room.first)
  if(host||reveal) return <>
    <Prompt title={reveal?host?'Mystery identities revealed':'You were '+room.identities?.[room.me]:'Guess your identity'} caption={reveal?'Round complete':room.topics?.length===1?room.topics[0]:room.accuracyOnly?'Accuracy only':'Race to solve'}/>
    {!reveal&&<p className="lead">Ask a yes-or-no question or follow your private clues. Type your guess on your phone.</p>}
    {first&&<div className="first-place"><Trophy/>{first.name} guessed first <span>+300</span></div>}
    <div className="identity-list">
      {room.players.filter(p=>!p.left).map(p=><div key={p.id} className={reveal&&p.answered?'winner':''}>
        <Face player={p} small me={room.me}/>
        {reveal?<b>{room.identities?.[p.id]}{!p.answered&&<small>Not solved</small>}</b>:p.answered?<CheckCircle2/>:<span>Guessing</span>}
      </div>)}
    </div>
  </>
  return <>
    <Prompt title="Who am I?" caption={room.category}/>
    <div className="clue-list">
      {room.clues!.slice(0,clues).map((text,index)=><div key={index}><b>{index+1}</b>{text}</div>)}
      {clues<4&&<span><LockKeyhole/>Next clue in {next}s</span>}
    </div>
    <GuessForm {...props} names/>
    <p className="phone-help">Ask a yes-or-no question out loud for help.</p>
    <details className="identity-details">
      <summary>Help the others: see who they are</summary>
      <div className="identity-list">{room.players.filter(p=>!p.left&&p.id!==room.me).map(p=><div key={p.id}>
        <Face player={p} small me={room.me}/><b>{room.identities?.[p.id]}</b>
      </div>)}</div>
    </details>
  </>
}
