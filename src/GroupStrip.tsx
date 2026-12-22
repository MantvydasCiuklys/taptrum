import {useEffect,useState} from 'react'
import {Check,Users} from 'lucide-react'
import {chosenGroup,groupCall,session,type Group} from './groups'
import './groups.css'

// Signed-in hosts pick who is playing before they pick a game.
export function GroupStrip(){
  const getToken=session.use()
  const chosen=chosenGroup.use()
  const [groups,setGroups]=useState<Group[]>([])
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
  </section>
}
