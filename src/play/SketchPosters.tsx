import {useState} from 'react'
import {ChevronDown} from 'lucide-react'
import type {Props} from '../players'
import Poster from './Poster'
import {makeSketches,makeStrip} from './sketchPrint'

export function Permit({room,busy,action}:Props){
  const relay=room.game==='relay'
  const [requested,set]=useState<boolean>()
  const checked=busy&&requested!==undefined?requested:relay?room.allowPosters:room.posterOK
  return <label className="poster-permit">
    <input type="checkbox" checked={!!checked} disabled={busy}
      onChange={e=>{
        set(e.target.checked)
        action({type:'posterOK',allow:e.target.checked})
      }}/> 
    <span>{relay?'Allow my art and captions in group posters':'Let the room save this drawing'}
      {checked&&<small>Turning this off won’t remove saved copies.</small>}
    </span>
  </label>
}

export function StoryPrint(props:Props){
  const {room,action,busy}=props
  const {chainIndex:index,chain,printable=[],mySketches=[]}=room
  const final=room.phase==='final'
  const shown=final||room.chainStep===(room.chainLength??0)-1
  const entries=final?chain:chain?.slice(1)
  const ready=shown&&index!=null&&entries?.length&&(final?printable.includes(index):room.posterOK)
  const player=room.me!=='host'

  return <div className="story-prints">
    {player&&<Permit {...props}/>}
    {final&&<p className="art-caption">Group posters need permission from everyone who contributed to that story.</p>}
    <div className="posters-row">
      {!!mySketches.length&&<Poster name="Taptrum-My-Sketches" describe="My sketches · Sketch Relay"
        label={mySketches.length===1?'My sketch':'My sketches'} create={()=>makeSketches(mySketches)} personal/>}
      {!!ready&&<div className="choose-story">
        {final&&printable.length>1&&<label>
          Story {index+1}<ChevronDown/>
          <select aria-label="Choose a story" value={index} disabled={busy}
            onChange={e=>action({type:'selectPrint',index:Number(e.target.value)})}>
            {printable.map(n=><option key={n} value={n}>Story {n+1}</option>)}
          </select>
        </label>}
        <Poster name={'Taptrum-Story-'+(index+1)} describe={'Sketch Relay · Story '+(index+1)}
          label={final&&printable.length===1?'Save story '+(index+1):'Save poster'}
          create={()=>makeStrip(entries!,index+1)} personal/>
      </div>}
    </div>
  </div>
}
