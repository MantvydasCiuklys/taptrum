import {useState} from 'react'
import {Coffee,UserPlus,ArrowLeft, ArrowRight, MonitorPlay, Pause, Radio, SlidersHorizontal, TimerReset, UserMinus} from 'lucide-react'
import {games} from './games'
import {nextStep,roundLabel} from './play/round'
import {FinishGame} from './play/FinishGame'
import {Face,type Props} from './players'
import {Modal,ModalTitle} from './Dialog'
import {ArrivalCount,Invite} from './Arrivals'
import {Transfer} from './Handoff'
import type {Player} from './protocol'
import './remote.css'

export function PlayerMenu({player,room,action,busy,close}:Props&{player:Player;close:()=>void}){
  const [leaving,remove]=useState(false)
  const linked=room.remote===player.id
  const other=room.players.find(p=>p.id===room.remote)
  return <Modal close={close} className="person-menu">
    {leaving?<><ModalTitle>Remove {player.name}?</ModalTitle>
      <p>They’ll leave this room. They can join again with the same room code.</p>
      <div className="dialog-actions">
        <button className="secondary" onClick={()=>remove(false)}>Cancel</button>
        <button className="primary" disabled={busy} onClick={()=>action({type:'kick',id:player.id},close)}>Remove player</button>
      </div>
    </>:<>
      <ModalTitle><Face player={player}/></ModalTitle>
      {!room.hosting&&!player.resting&&<>
      <h3>TV remote</h3>
      <p>{linked?'This phone can start games, change settings and move through rounds. The big screen keeps its controls.':
        'Let this player run the game from their phone. You can still use the big screen at any time.'}</p>
      {!linked&&other&&<p>The remote will move from {other.name} to {player.name}.</p>}
      <button className="primary" disabled={busy||(!linked&&!player.connected)}
        onClick={()=>action({type:'remote',id:linked?null:player.id},close)}><MonitorPlay/>{linked?'Take back remote':'Give TV remote'}</button>
      </>}
      {!room.hosting&&!linked&&<>
        <p className="rest-help">{player.resting?'Sitting out the next game. They’ll rejoin automatically when the lobby opens again.':'Stepping away? Save their seat and game night wins for one game.'}</p>
        <button className="secondary rest-player" disabled={busy}
          onClick={()=>action({type:'rest',resting:!player.resting,id:player.id},close)}>
          {player.resting?<><UserPlus/>Bring back in</>:<><Coffee/>Sit out once</>}
        </button>
      </>}
      <Transfer room={room} player={player} busy={busy} action={action} done={close}/>
      <button className="text-button remove" onClick={()=>remove(true)}><UserMinus/>Remove player</button>
    </>}
  </Modal>
}

export function Remote({room,busy,action,back}:Props&{back:()=>void}){
  const [open,setOpen]=useState(false)
  const review=room.questionReview?.state==='control'&&room.questionReview.requests>0
  const step=nextStep(room)
  if(room.me!==room.remote||room.pausedMs)return null
  const title=room.hosting?'Host controls':'TV remote'
  return <>
    <button className="phone-remote" aria-label={title} title={title} onClick={()=>setOpen(true)}>
      {room.hosting?<SlidersHorizontal/>:<MonitorPlay/>}<span>{room.hosting?'Host':'Remote'}</span>
    </button>
    {open&&<Modal close={()=>setOpen(false)} className="remote-panel">
      <ModalTitle>{title}</ModalTitle>
      <p>{games[room.game].title} · {roundLabel(room)}</p>
      <ArrivalCount room={room}/>
      <div className="remote-buttons">
        {room.hosting&&!room.locked&&<Invite room={room}/>}
        {room.canPause&&<button className="secondary" disabled={busy} onClick={()=>action({type:'pause'},()=>setOpen(false))}><Pause/>Pause game</button>}
        {room.phase==='play'&&room.endAt>0&&(!room.flip||room.flip.step==='live')&&!room.flip?.stealing&&games[room.game].seconds>0&&room.extensions<4&&
          <button className="secondary" onClick={()=>action({type:'extend'},()=>setOpen(false))} disabled={busy}><TimerReset/>Add 30 seconds</button>}
        {room.game==='cross'&&room.stage==='judge'&&room.phase==='play'&&
          <button className="secondary" disabled={busy} onClick={()=>action({type:'cross',op:'accept',round:room.round},()=>setOpen(false))}>
            Accept word
          </button>}
        {review?<button className="secondary" onClick={()=>setOpen(false)}>Back to the challenge</button>:
          !games[room.game].seconds&&room.phase==='play'?<FinishGame room={room} action={action} busy={busy}/>:
          <button className="primary" disabled={busy} onClick={()=>action({type:step.action},()=>setOpen(false))}>{step.label}<ArrowRight/></button>}
      </div>
      <button className="text-button" onClick={()=>{setOpen(false);back()}}><ArrowLeft/>Back to lobby</button>
    </Modal>}
  </>
}

export function RemoteHint(){
  return <p className="remote-hint"><Radio/>You have the TV remote</p>
}
