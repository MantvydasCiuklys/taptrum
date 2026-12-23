import {useState} from 'react'
import {ArrowLeftRight,Coffee,UserPlus,ArrowLeft, ArrowRight, FastForward, MonitorPlay, Pause, Radio, SlidersHorizontal, TimerReset, UserMinus, UserPen} from 'lucide-react'
import {games} from './games'
import {lastWord,nextStep,roundLabel} from './play/round'
import {FinishGame} from './play/FinishGame'
import {Face,type Props} from './players'
import {Modal,ModalTitle} from './Dialog'
import {ArrivalCount,Invite} from './Arrivals'
import {seatCall} from './groups'
import {teamNames} from '../shared/teams.mjs'
import type {Player} from './protocol'
import './remote.css'

export function PlayerMenu({player,room,action,busy,close}:Props&{player:Player;close:()=>void}){
  const [leaving,remove]=useState(false)
  const [handing,hand]=useState(false)
  const [asking,ask]=useState(false)
  const [problem,setProblem]=useState('')
  const canAsk=!!room.group&&(room.me==='host'||room.hosting)
  const linked=room.remote===player.id
  const other=room.players.find(p=>p.id===room.remote)
  return <Modal close={close} className="person-menu">
    {leaving?<><ModalTitle>Remove {player.name}?</ModalTitle>
      <p>They’ll leave this room. They can join again with the same room code.</p>
      <div className="dialog-actions">
        <button className="secondary" onClick={()=>remove(false)}>Cancel</button>
        <button className="primary danger" disabled={busy} onClick={()=>action({type:'kick',id:player.id},close)}>Remove player</button>
      </div>
    </>:handing?<><ModalTitle>Make {player.name} the host?</ModalTitle>
      <p>Their phone will start games and change settings. You stay in as a player.</p>
      <div className="dialog-actions">
        <button className="secondary" onClick={()=>hand(false)}>Cancel</button>
        <button className="primary" disabled={busy||!player.connected} onClick={()=>action({type:'passHost',id:player.id},close)}>Make host</button>
      </div>
    </>:<>
      <ModalTitle><Face player={player}/></ModalTitle>
      {player.team!==undefined&&<button className="secondary" disabled={busy}
        onClick={()=>action({type:'teams',op:'switch',id:player.id},close)}><ArrowLeftRight/>Move to {teamNames[1-player.team]}</button>}
      {!room.hosting&&!player.resting&&<>
      <h3>{linked?'Running the game':'Need a hand?'}</h3>
      <p>{linked?'This phone can start games, change settings and move through rounds. The big screen keeps its controls.':
        'Let this player run the game from their phone. You can still use the big screen at any time.'}</p>
      {!linked&&other&&<p>The remote will move from {other.name} to {lastWord(player.name)}.</p>}
      <button className="secondary" disabled={busy||(!linked&&!player.connected)}
        onClick={()=>action({type:'remote',id:linked?null:player.id},close)}><MonitorPlay/>{linked?'Take back the remote':'Let '+lastWord(player.name)+' run the game'}</button>
      </>}
      {!room.hosting&&!linked&&<>
        <p className="rest-help">{player.resting?'Sitting out the next game. They’ll rejoin automatically when the lobby opens again.':'Stepping away? Save their seat and game night wins for one game.'}</p>
        <button className="secondary rest-player" disabled={busy}
          onClick={()=>action({type:'rest',resting:!player.resting,id:player.id},close)}>
          {player.resting?<><UserPlus/>Bring back in</>:<><Coffee/>Sit out once</>}
        </button>
      </>}
      {room.hosting&&!player.resting&&<button className="secondary" disabled={busy||!player.connected}
        onClick={()=>hand(true)}><ArrowLeftRight/>Make {player.name} the host</button>}
      {canAsk&&<button className="text-button" disabled={asking} onClick={async()=>{
        ask(true)
        const reply=await seatCall('askAgain',{player:player.id})
        ask(false)
        if(reply.ok)close()
        else setProblem(reply.error)
      }}><UserPen/>Wrong person in {room.group?.name}? Ask again</button>}
      {problem&&<p role="alert" className="form-error">{problem}</p>}
      <button className="text-button remove" onClick={()=>remove(true)}><UserMinus/>Remove player</button>
    </>}
  </Modal>
}

export function Remote({room,busy,action,back}:Props&{back:()=>void}){
  const [open,setOpen]=useState(false)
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
        {room.hosting&&<Invite room={room} action={action} busy={busy}/>}
        {room.canPause&&<button className="secondary" disabled={busy} onClick={()=>action({type:'pause'},()=>setOpen(false))}><Pause/>Pause game</button>}
        {room.phase==='play'&&room.endAt>0&&(!room.flip||room.flip.step==='live')&&games[room.game].seconds>0&&room.extensions<4&&
          <button className="secondary" onClick={()=>action({type:'extend'},()=>setOpen(false))} disabled={busy}><TimerReset/>Add 30 seconds</button>}
        {room.phase==='reveal'&&!room.flip&&room.game!=='relay'&&<>
          {room.endAt>0&&<button className="secondary" disabled={busy} onClick={()=>action({type:'hold'},()=>setOpen(false))}><Pause/>Hold these results</button>}
          <button className="secondary" disabled={busy} onClick={()=>action({type:'autoNext',on:!room.autoNext},()=>setOpen(false))}>
            <FastForward/>{room.autoNext?'Stop automatic rounds':'Start rounds automatically'}</button>
        </>}
        {room.game==='cross'&&room.stage==='judge'&&room.phase==='play'&&
          <button className="secondary" disabled={busy} onClick={()=>action({type:'cross',op:'accept',round:room.round},()=>setOpen(false))}>
            Accept word
          </button>}
        {!games[room.game].seconds&&room.phase==='play'?<FinishGame room={room} action={action} busy={busy}/>:
          <button className="primary" disabled={busy} onClick={()=>action({type:step.action},()=>setOpen(false))}>{step.label}<ArrowRight/></button>}
      </div>
      <button className="text-button" onClick={()=>{setOpen(false);back()}}><ArrowLeft/>Back to lobby</button>
    </Modal>}
  </>
}

export function RemoteHint(){
  return <p className="remote-hint"><Radio/>You can run the game from this phone</p>
}
