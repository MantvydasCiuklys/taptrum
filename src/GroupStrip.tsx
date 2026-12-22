import {lazy,Suspense,useEffect,useState} from 'react'
import {Check,Settings2,Users} from 'lucide-react'
import {chosenGroup,groupCall,session,type Group} from './groups'
import './groups.css'

const ManageGroup=lazy(()=>import('./ManageGroup'))

// Signed-in hosts pick who is playing before they pick a game.
export function GroupStrip(){
  const getToken=session.use()
  const chosen=chosenGroup.use()
  const [groups,setGroups]=useState<Group[]>([])
  const [managing,manage]=useState<Group|null>(null)
  useEffect(()=>{
    let active=true
    setGroups([])
    if(getToken)void getToken().then(token=>groupCall<{groups:Group[]}>('list',{},token)).then(reply=>{
      if(active&&reply.ok)setGroups(reply.groups)
    },()=>{})
    return ()=>{active=false}
  },[getToken])
  if(!groups.length)return null
  return <section className="group-strip" aria-label="Saved groups">
    <span><Users/>{chosen?'Pick a game to start':'Play with'}</span>
    <div>{groups.map(g=>{
      const selected=chosen?.id===g.id
      return <button key={g.id} aria-pressed={selected} onClick={()=>chosenGroup.set(selected?null:g)}>
        {selected&&<Check/>}{g.name}
      </button>
    })}</div>
    {(chosen||groups.length===1)&&<button className="icon manage" aria-label={'Manage '+(chosen??groups[0]).name} title="History and settings"
      onClick={()=>manage(chosen??groups[0])}><Settings2/></button>}
    {managing&&<Suspense fallback={null}><ManageGroup key={managing.id} group={managing} close={()=>manage(null)} changed={group=>{
      const next=groups.flatMap(g=>g.id===managing.id?group?[group]:[]:[g])
      setGroups(next)
      if(chosen?.id===managing.id)chosenGroup.set(group)
      if(!group)manage(null)
    }}/></Suspense>}
  </section>
}
