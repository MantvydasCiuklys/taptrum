import {useDraft} from './useDraft'
import {Send} from 'lucide-react'
import {Face, type Props} from '../players'
import {Prompt,Hint} from './controls'
import {Responses} from './Party'

export default function Sync({room,busy,action}:Props){
  const [value,setValue]=useDraft(room)
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const groups=room.matches??[]
  const biggest=groups[0]?.ids.length??0
  const all=biggest===room.players.length
  const caption=reveal?(all?'Everyone matched!':biggest>1?'The matches':'No matches this time'):'Think alike'
  const intro='Type what you think your friends will type.'
  return <>
    <Prompt title={room.prompt} caption={caption}/>
    {reveal?<div className="pair-groups">{groups.map(group=>
      <section key={group.ids[0]} className={group.ids.length>1?'matched':''}>
        <h3>{group.text}</h3>
        <div>{room.players.filter(p=>group.ids.includes(p.id)).map(p=>
          <Face key={p.id} player={p} small/>
        )}</div>
        {group.ids.length>1&&<b>+{(group.ids.length-1)*250} each</b>}
      </section>
    )}</div>:host?<><p className="lead">{intro}</p><Responses room={room}/></>:
    room.answer!==undefined?<><Hint label="Answer locked in" positive/>
      <p className="phone-help">Waiting to see who matched…</p></>:
    <form className="sync-entry" onSubmit={e=>{
      e.preventDefault()
      if(value.trim()&&!busy)action({type:'answer',round:room.round,value:value.trim()})
    }}>
      <p>{intro}</p>
      <input placeholder="One short answer" aria-label="Your answer" maxLength={36} autoComplete="off"
        value={value} onChange={e=>setValue(e.target.value)}/>
      <button className="primary" disabled={busy||!value.trim()}>Lock in<Send/></button>
    </form>}
  </>
}
