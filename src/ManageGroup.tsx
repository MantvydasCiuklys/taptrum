import {useEffect,useState} from 'react'
import {ArrowLeft,Merge,Pencil,Trash2,UserMinus} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import Avatar from './Avatar'
import {Table} from './AllTime'
import {PastNights} from './PastNights'
import type {StartPlan} from './LineupSharing'
import {groupCall,session,type Details,type Group,type Standing} from './groups'
import './night.css'
import './groups.css'

type Step={view:'group'|'rename'|'delete'}|{view:'person'|'merge'|'remove';person:Standing}|{view:'confirm';person:Standing;into:Standing}

export default function ManageGroup({group,close,changed,replay}:{group:Group;close:()=>void;changed:(group:Group|null)=>void;replay:StartPlan}){
  const [data,setData]=useState<Details>()
  const [history,showHistory]=useState(true)
  const [step,go]=useState<Step>({view:'group'})
  const [name,setName]=useState(group.name)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function call(action:string,body:object={}){
    setBusy(true)
    setError('')
    const token=await session.get()?.().catch(()=>null)
    const reply=await groupCall<Partial<Details>>(action,{...body,group:group.id},token)
    setBusy(false)
    if(!reply.ok){
      setError(reply.error)
      return
    }
    if(action==='delete')return changed(null)
    if(!reply.group||!reply.standings||!reply.nights)return
    setData({group:reply.group,standings:reply.standings,nights:reply.nights})
    if(reply.group.name!==group.name)changed(reply.group)
    move({view:'group'})
  }
  function move(next:Step){
    setError('')
    go(next)
  }
  useEffect(()=>{void call('details')},[])
  const title=data?.group.name??group.name
  const back=<button className="text-button" disabled={busy} onClick={()=>move(step.view==='confirm'||step.view==='merge'||step.view==='remove'?{view:'person',person:step.person}:{view:'group'})}><ArrowLeft/>Back</button>
  const problem=error&&<p role="alert" className="form-error">{error}</p>
  return <Modal className="night manage-group" pinned close={close}>
    {step.view==='group'&&<>
      <ModalTitle>{title}</ModalTitle>
      {problem}
      {!data?error?<button className="secondary small" disabled={busy} onClick={()=>void call('details')}>Try again</button>:
        <p role="status">Loading…</p>:<>
        {data.nights.length>0&&<div className="night-tabs" role="group" aria-label="Group history">
          <button aria-pressed={history} onClick={()=>showHistory(true)}>Past nights</button>
          <button aria-pressed={!history} onClick={()=>showHistory(false)}>Players</button>
        </div>}
        {history&&data.nights.length>0?<PastNights nights={data.nights} family={replay.family} replay={{...replay,group:data.group}}/>:
          data.standings.length?<><p>All-time wins · {data.standings.length} {data.standings.length===1?'player':'players'}</p>
            <Table standings={data.standings} pick={person=>move({view:'person',person})}/></>:<p>No games saved yet.</p>}
        <div className="group-choices">
          <button className="secondary small" onClick={()=>{setName(title);move({view:'rename'})}}><Pencil/>Rename</button>
          <button className="text-button remove" onClick={()=>move({view:'delete'})}><Trash2/>Delete group</button>
        </div>
      </>}
    </>}
    {step.view==='rename'&&<form className="join-form" onSubmit={e=>{e.preventDefault();if(!busy&&name.trim())void call('rename',{name})}}>
      <ModalTitle>Rename group</ModalTitle>
      <label>Group name<input autoFocus maxLength={30} value={name} onChange={e=>setName(e.target.value)}/></label>
      {problem}
      <button className="primary" disabled={busy||!name.trim()}>Save name</button>{back}
    </form>}
    {step.view==='delete'&&<>
      <ModalTitle>Delete {title}?</ModalTitle>
      <p>This deletes every person, night and win in this group. It can’t be undone.</p>
      {problem}
      <div className="dialog-actions"><button className="secondary" disabled={busy} onClick={()=>move({view:'group'})}>Cancel</button>
        <button className="primary danger" disabled={busy} onClick={()=>void call('delete')}>Delete group</button></div>
    </>}
    {step.view==='person'&&<>
      <ModalTitle>{step.person.name}</ModalTitle>
      <div className="person-options">
        {data&&data.standings.length>1&&<button className="secondary" onClick={()=>move({view:'merge',person:step.person})}><Merge/>Same person as…</button>}
        <button className="secondary" onClick={()=>move({view:'remove',person:step.person})}><UserMinus/>Remove from group</button>
      </div>{back}
    </>}
    {step.view==='merge'&&<>
      <ModalTitle>Merge {step.person.name} with…</ModalTitle>
      <p>Pick the name to keep. {step.person.name}’s games and wins move to it.</p>
      <div className="group-names">{data?.standings.filter(s=>s.id!==step.person.id).map(s=>
        <button key={s.id} onClick={()=>move({view:'confirm',person:step.person,into:s})}>
          <Avatar index={s.avatar} size={26}/><span>{s.name}<small>{s.games} {s.games===1?'game':'games'}</small></span>
        </button>)}</div>{back}
    </>}
    {step.view==='confirm'&&<>
      <ModalTitle>Merge into {step.into.name}?</ModalTitle>
      <p>{step.person.name} disappears from the group, and {step.into.name} keeps the games and wins of both. This can’t be undone.</p>
      {problem}
      <div className="dialog-actions">{back}<button className="primary" disabled={busy}
        onClick={()=>void call('merge',{from:step.person.id,into:step.into.id})}>Merge</button></div>
    </>}
    {step.view==='remove'&&<>
      <ModalTitle>Remove {step.person.name}?</ModalTitle>
      <p>Their name and wins are deleted from every night. This can’t be undone.</p>
      {problem}
      <div className="dialog-actions">{back}<button className="primary danger" disabled={busy}
        onClick={()=>void call('remove',{member:step.person.id})}>Remove</button></div>
    </>}
  </Modal>
}
