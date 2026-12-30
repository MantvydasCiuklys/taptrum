import { useState } from 'react'
import { LockKeyhole, LockKeyholeOpen, Settings2, ShieldCheck, Tv, VenetianMask } from 'lucide-react'
import { Modal, ModalTitle } from './Dialog'
import { Transfer } from './Handoff'
import type { Props } from './players'
import './host.css'

export default function RoomControls({room,action,busy}:Props){
  const [open,show]=useState(false)
  const pace=room.autoNext?'Auto':room.autoSeconds??0
  return <>
    <button className="room-tools" aria-label="Room controls" title="Room controls"
      onClick={()=>show(true)} aria-haspopup="dialog">
      {room.locked?<LockKeyhole/>:<Settings2/>}<span>{room.locked?'Locked':'Room'}</span>
    </button>
    {open&&<Modal className="room-controls" close={()=>show(false)}>
      <ModalTitle>Room controls</ModalTitle>
      <div className="host-controls">
        <fieldset className="host-pace">
          <legend>Auto-advance</legend>
          <p aria-live="polite">{pace==='Auto'?'Rounds advance at a pace that fits the game and group size. You start each game.':
            pace?'Rounds and queued games advance after '+pace+' seconds. Tap Hold for more time.':
            'You advance each round. Choose Auto for rounds only, or set a delay to run the queue too.'}</p>
          <div className="segmented">
            {([0,'Auto',6,10,15] as const).map(seconds=><button key={seconds} aria-pressed={pace===seconds}
              disabled={busy||room.pausedMs!=null}
              onClick={()=>{if(seconds!==pace)action(seconds==='Auto'?{type:'autoNext',on:true}:{type:'autoAdvance',seconds})}}>
              {seconds==='Auto'?seconds:seconds?seconds+'s':'Off'}
            </button>)}
          </div>
        </fieldset>
        <button className="host-choice" role="switch" aria-checked={!!room.locked}
          disabled={busy} onClick={()=>action({type:'lock',locked:!room.locked})}>
          {room.locked?<LockKeyhole/>:<LockKeyholeOpen/>}
          <span><b>Lock room</b><small>{room.locked?'Only returning players can reconnect.':'Anyone with the code can join.'}</small></span>
          <i/>
        </button>
        {import.meta.env.VITE_TRANSPORT!=='cloud'&&<button className="host-choice" role="switch" aria-checked={!!room.tvDistance}
          disabled={busy} onClick={()=>action({type:'tvDistance',enabled:!room.tvDistance})}>
          <Tv/><span><b>TV distance mode</b><small>Larger text and rotating scores on TV.</small></span><i/>
        </button>}
        <button className="host-choice" role="switch" aria-checked={!!room.errands}
          disabled={busy||!!room.pausedMs||room.flow?.kind==='ready'}
          onClick={()=>action({type:'errands',enabled:!room.errands})}>
          <VenetianMask/><span><b>Secret Errands</b><small>Optional challenges across games.</small></span><i/>
        </button>
        {room.family&&<div className="host-choice">
          <ShieldCheck/><span><b>Family mode</b><small>Only selected games and built-in topics. Players’ own words aren’t filtered.</small></span>
        </div>}
      </div>
      <Transfer room={room} busy={busy} action={action}/>
      <button className="primary" onClick={()=>show(false)}>Done</button>
    </Modal>}
  </>
}
