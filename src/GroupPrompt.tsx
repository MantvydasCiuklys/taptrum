import {useEffect,useState} from 'react'
import {Check,Shield} from 'lucide-react'
import {groupSearch,seatCall,type Member} from './groups'
import {GroupSearch} from './GroupSearch'
import Avatar from './Avatar'
import type {Room} from './protocol'
import './groups.css'

type Answer={member?:string;members:Member[];suggested?:string}
type Status='ask'|'yes'|'no'

export function GroupPrompt({room}:{room:Room}){
  const {name,saved}=room.group??{}
  if(!name||!saved)return null
  // Discard both old suggestions and pending replies if the room changes.
  return <Preference key={JSON.stringify([room.code,room.me,name,saved])} room={room} name={name} saved={saved}/>
}

function Preference({room,name,saved:initial}:{room:Room;name:string;saved:Status}){
  const [saved,status]=useState(initial)
  const [answer,setAnswer]=useState<Answer>()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [all,showAll]=useState(false)
  const [query,search]=useState('')
  const [editing,edit]=useState(saved==='ask')
  const [attempt,retry]=useState(0)
  const optedOut=saved==='no'
  // Only the server can read the device cookie. A matching name can be
  // recognized automatically, but its owner still gets the privacy control.
  useEffect(()=>{
    if(!editing||saved==='yes')return
    let active=true
    setError('')
    void seatCall<Answer>('member',{groupName:name}).then(reply=>{
      if(!active)return
      if(reply.ok&&reply.member){status('yes');edit(false)}
      else if(reply.ok)setAnswer(reply)
      else setError(reply.error)
    })
    return ()=>{active=false}
  },[editing,saved,name,attempt])

  async function choose(choice:string){
    if(busy)return
    setBusy(true)
    setError('')
    const reply=await seatCall<Answer>('member',{choice,groupName:name,resume:optedOut})
    if(reply.ok){
      status(choice==='none'?'no':'yes')
      close()
    }else{
      setError(reply.error)
      // Someone else may have just taken that name.
      if(choice!=='none'){
        const latest=await seatCall<Answer>('member',{groupName:name})
        if(latest.ok&&latest.member){status('yes');close()}
        else if(latest.ok)setAnswer(latest)
      }
    }
    setBusy(false)
  }
  function close(){
    search('')
    showAll(false)
    setError('')
    setAnswer(undefined)
    edit(false)
  }

  if(!editing)return <div className="group-status">
    {optedOut?<Shield/>:<Check/>}
    <span>{optedOut?'Saving off for ':'Saving wins to '}{name}</span>
    <button className="text-button" onClick={()=>edit(true)}>Change</button>
  </div>
  const problem=error&&<p role="alert" className="form-error">{error}</p>
  const cancel=<button className="text-button" disabled={busy} onClick={close}>Cancel</button>
  if(saved==='yes')return <section className="group-prompt panel" aria-label={name}>
    <h3>Stop saving to {name}?</h3>
    <p>Removes your results from this room’s group history and forgets this phone. Live scores and previous rooms stay the same.</p>
    {problem}
    <div className="group-choices">{cancel}
      <button className="secondary small" disabled={busy} onClick={()=>void choose('none')}>Stop saving</button>
    </div>
  </section>
  if(!answer)return <div className="group-status">
    {problem||<span role="status">Checking saved group…</span>}
    {error&&<button className="text-button" disabled={busy} onClick={()=>retry(n=>n+1)}>Try again</button>}
    {error&&!optedOut&&<button className="text-button" disabled={busy} onClick={()=>void choose('none')}>Don’t save me</button>}
    {optedOut&&cancel}
  </div>

  const {members,suggested}=answer
  const mine=room.players.find(p=>p.id===room.me)?.name.toLowerCase()
  const likely=(m:Member)=>Number(m.id===suggested)*2+Number(m.name.toLowerCase()===mine)
  const sorted=[...members].sort((a,b)=>likely(b)-likely(a))
  const term=groupSearch(query)
  const shown=all?sorted.filter(m=>groupSearch(m.name).includes(term)):sorted.slice(0,6)
  return <section className="group-prompt panel" aria-label={name}>
    <h3>{members.length?'Played with '+name+' before?':'Keep your wins with '+name+'?'}</h3>
    <p>{optedOut?'Only future games will count.':'This group keeps your name, games and wins unless you opt out.'}
      {members.length?' Tap your name to link this phone.':' Saving remembers this phone.'}</p>
    {all&&(query||sorted.length>12)&&<GroupSearch query={query} change={search}/>}
    {term&&!shown.length&&<p role="status">No matching names. Try your old nickname.</p>}
    {shown.length>0&&<div className="group-names" data-all={all||undefined}>{shown.map(m=>
      <button key={m.id} disabled={busy} onClick={()=>void choose(m.id)}><Avatar index={m.avatar} size={28}/><span>{m.name}</span></button>)}
      {!all&&sorted.length>shown.length&&<button onClick={()=>showAll(true)}><span>{sorted.length-shown.length} more</span></button>}
    </div>}
    {problem}
    <div className="group-choices">
      <button className="secondary small" disabled={busy} onClick={()=>void choose('new')}>{members.length?'I’m new':optedOut?'Save future games':'Keep my wins'}</button>
      {optedOut?cancel:<button className="text-button" disabled={busy} onClick={()=>void choose('none')}>Don’t save me</button>}
    </div>
  </section>
}
