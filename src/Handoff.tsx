import { useEffect, useState } from 'react'
import { ArrowRight, Check, ChevronRight, Crown, Send } from 'lucide-react'
import { Modal, ModalTitle } from './Dialog'
import { Face, type Props } from './players'
import type { Room, Player } from './protocol'

function useInvitation(room:Room){
  const [expired,setExpired]=useState('')
  const offer=room.hostOffer
  const ends=offer?(room.receivedAt??Date.now())+offer.until-room.serverNow:0
  useEffect(()=>{
    if(!offer)return
    const handle=window.setTimeout(()=>setExpired(offer.key),Math.max(0,ends-Date.now()))
    return ()=>window.clearTimeout(handle)
  },[ends,offer?.key])
  return offer&&offer.key!==expired&&ends>Date.now()?offer:undefined
}

export function Transfer({room,action,busy,player,done}:Props&{player?:Player;done?:()=>void}){
  const [selected,choose]=useState<string>()
  const [open,show]=useState(false)
  const offer=useInvitation(room)
  const target=room.players.find(p=>p.id===offer?.id)
  const options=room.players.filter(p=>p.connected&&!p.left&&!p.resting&&p.id!==room.me)
  const choice=options.find(p=>p.id===(player?.id??selected))
  const close=()=>{show(false);choose(undefined)}
  const finish=()=>{close();done?.()}
  if(room.sharedPhone||room.flow?.kind==='ready'||room.tiebreak?.stage==='answer')return null
  if(room.phase!=='lobby'&&room.phase!=='final'&&!room.pausedMs)return null
  if(player&&!choice||!target&&!options.length)return null
  if(target&&(!player||player.id===target.id))return <div className="pending-host">
    <span role="status">Waiting for {target.name} to take over</span>
    <button className="text-button" disabled={busy} onClick={()=>action({type:'offerHost',id:null},finish)}>Cancel invite</button>
  </div>
  return <>
    <button className="secondary pass-host" onClick={()=>show(true)} disabled={busy}>
      <Crown/>Pass hosting{!player&&<ChevronRight/>}
    </button>
    {open&&<Modal close={close} className="pass-room">
      {choice?<><ModalTitle>Pass hosting to {choice.name}?</ModalTitle>
        <p>They’ll control the room after they accept. The scores, queue and paired TV will stay connected.</p>
        <p>{room.hosting?'You’ll keep playing from this device.':'This device will switch to a shared display.'} Personal playlists stay on this device.</p>
        <div className="dialog-actions">
          <button className="secondary" onClick={close}>Cancel</button>
          <button className="primary" disabled={busy} onClick={()=>action({type:'offerHost',id:choice.id},finish)}>
            <Send/>Send invite
          </button>
        </div></>:<>
        <ModalTitle>Pass hosting</ModalTitle>
        <p>Choose someone to invite. You’ll stay in control until they accept.</p>
        <div className="pass-options">{options.map(p=><button key={p.id} className="secondary" onClick={()=>choose(p.id)}>
          <Face player={p} small/><ArrowRight/>
        </button>)}</div>
        {!options.length&&<p>No other players are connected.</p>}
      </>}
    </Modal>}
  </>
}

export function TakeOver({room,action,busy}:Props){
  const invitation=useInvitation(room)
  if(!invitation||invitation.id!==room.me||room.hosting||room.display)return null
  function reply(accept:boolean){
    if(invitation&&!busy)action({type:'answerHost',accept,key:invitation.key})
  }
  return <Modal close={()=>reply(false)} className="pass-room">
    <ModalTitle>Take over as host?</ModalTitle>
    <p>You’ll keep your seat and score. You’ll also control room {room.code}, the queue and any paired TV.</p>
    <p>Keep this tab open while you host.</p>
    <div className="dialog-actions">
      <button className="secondary" disabled={busy} onClick={()=>reply(false)}>Decline</button>
      <button className="primary" disabled={busy} onClick={()=>reply(true)}><Check/>Take over</button>
    </div>
  </Modal>
}
