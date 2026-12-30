import {lazy,Suspense,useEffect,useState} from 'react'
import {Check,ChevronRight,History,Users,X} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {chosenGroup,groupCall,session,type Group} from './groups'
import type {StartPlan} from './LineupSharing'
import './groups.css'

const ManageGroup=lazy(()=>import('./ManageGroup'))

// Browsing history must never arm a room to save players to that group.
export function GroupStrip(props:StartPlan){
  const getToken=session.use()
  const chosen=chosenGroup.use()
  const [groups,setGroups]=useState<Group[]>([])
  const [managing,manage]=useState<Group|null>(null)
  const [open,show]=useState(false)
  const [error,problem]=useState('')
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    let active=true
    setGroups([])
    problem('')
    manage(null)
    show(false)
    if(!getToken)return
    const load=async()=>{
      const token=await getToken().catch(()=>null)
      if(!active)return
      const reply=await groupCall<{groups:Group[]}>('list',{},token)
      if(!active)return
      if(!reply.ok){
        chosenGroup.set(null)
        problem(reply.error)
        return
      }
      const selected=chosenGroup.get()
      if(selected)chosenGroup.set(reply.groups.find(g=>g.id===selected.id)??null)
      setGroups(reply.groups)
    }
    void load()
    return ()=>{active=false}
  },[getToken,attempt])
  if(!getToken)return null
  if(error)return <section className="group-strip" aria-label="Saved groups">
    <span role="alert">Groups unavailable. {error}</span>
    <button className="text-button" onClick={()=>retry(n=>n+1)}>Try again</button>
  </section>
  if(!groups.length)return null
  return <section className="group-strip" aria-label="Saved groups">
    <button className="secondary small" aria-haspopup="dialog" onClick={()=>show(true)}>
      <Users/>Saved groups<ChevronRight/>
    </button>
    {chosen&&<button className="chosen-group" onClick={()=>chosenGroup.set(null)}
      aria-label={'Stop saving the next room to '+chosen.name} title="Remove from next room">
      <Check/><span>Next room · {chosen.name}</span><X/>
    </button>}
    {open&&<Modal className="pick-group" pinned close={()=>show(false)}>
      <ModalTitle>Saved groups</ModalTitle>
      <p>Pick a group to save the next room’s wins. Players can see its names and past games, or opt out of saving.</p>
      <div className="pick-group-list">{groups.map(group=>{
        const selected=chosen?.id===group.id
        return <div key={group.id}>
          <button className="group-toggle" aria-pressed={selected} disabled={props.busy} onClick={()=>{
            chosenGroup.set(selected?null:group)
            show(false)
          }}>
            <span><strong>{group.name}</strong>
              <small>{selected?'Selected · Tap to remove':group.usedAt?'Last used '+new Date(group.usedAt).toLocaleDateString():'Use for next room'}</small>
            </span>{selected?<Check/>:<ChevronRight/>}
          </button>
          <button className="text-button" aria-haspopup="dialog" title="History and settings"
            aria-label={'History and settings for '+group.name} onClick={()=>manage(group)}><History/>History</button>
        </div>
      })}</div>
    </Modal>}
    {managing&&<Suspense fallback={null}><ManageGroup key={managing.id} group={managing} replay={props} close={()=>manage(null)} changed={group=>{
      setGroups(groups.flatMap(g=>g.id===managing.id?group?[{...g,...group}]:[]:[g]))
      if(chosen?.id===managing.id)chosenGroup.set(group)
      manage(group)
    }}/></Suspense>}
  </section>
}
