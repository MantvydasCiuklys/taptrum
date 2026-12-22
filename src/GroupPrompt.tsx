import {useEffect,useState} from 'react'
import {seatCall,type Member} from './groups'
import Avatar from './Avatar'
import type {Room} from './protocol'
import './groups.css'

type Answer={member?:string;members:Member[];suggested?:string}

// A phone that played before is matched without asking. The cookie that
// does this can't be read here, so only the server knows the answer.
export function GroupPrompt({room}:{room:Room}){
  const [answer,setAnswer]=useState<Answer>()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [all,showAll]=useState(false)
  const ask=room.group?.saved==='ask'
  const name=room.group?.name
  async function send(choice?:string){
    setBusy(true)
    setError('')
    const reply=await seatCall<Answer>('member',choice===undefined?{}:{choice})
    if(reply.ok)setAnswer(reply)
    else{
      setError(reply.error)
      // Someone else may have just taken that name.
      if(choice!==undefined){
        const latest=await seatCall<Answer>('member')
        if(latest.ok)setAnswer(latest)
      }
    }
    setBusy(false)
  }
  useEffect(()=>{if(ask)void send()},[ask,name])
  if(!ask||!answer||answer.member)return null
  const {members,suggested}=answer
  const mine=room.players.find(p=>p.id===room.me)?.name.toLowerCase()
  const likely=(m:Member)=>Number(m.id===suggested)*2+Number(m.name.toLowerCase()===mine)
  const sorted=[...members].sort((a,b)=>likely(b)-likely(a))
  const shown=all?sorted:sorted.slice(0,6)
  return <section className="group-prompt panel" aria-label={name}>
    <h3>{members.length?'Played with '+name+' before?':'Keep your wins with '+name+'?'}</h3>
    <p>{members.length?'Tap your name to carry on with your wins.':'This phone will be remembered next time.'}</p>
    {shown.length>0&&<div className="group-names">{shown.map(m=>
      <button key={m.id} disabled={busy} onClick={()=>void send(m.id)}><Avatar index={m.avatar} size={28}/><span>{m.name}</span></button>)}
      {sorted.length>shown.length&&<button onClick={()=>showAll(true)}><span>{sorted.length-shown.length} more</span></button>}
    </div>}
    {error&&<p role="alert" className="form-error">{error}</p>}
    <div className="group-choices">
      <button className={members.length?'secondary small':'primary'} disabled={busy} onClick={()=>void send('new')}>{members.length?'I’m new':'Keep my wins'}</button>
      <button className="text-button" disabled={busy} onClick={()=>void send('none')}>Don’t save me</button>
    </div>
  </section>
}
