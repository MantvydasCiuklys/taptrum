import {useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {Check,ChevronRight,Eye,EyeOff,LockKeyhole,Shuffle,VenetianMask} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {Face,type Props} from './players'
import type {Room} from './protocol'
import './errands.css'

function Journal({room}:{room:Room}){
  const {recent,scores}=room.errands!
  if(!recent.length)return null
  return <section className="errand-journal">
    <h3>Completed tonight</h3>
    <div>{scores.map(({id,total})=>{
      const player=room.players.find(p=>p.id===id)
      return player?<span key={id}><Face player={player} small/><strong>{total}</strong></span>:null
    })}</div>
    {recent.map(({number,id,text})=><p key={number}><b>{room.players.find(p=>p.id===id)?.name}</b> {text}</p>)}
  </section>
}

function ErrandPanel({room,action,busy,close}:Props & {close:()=>void}){
  const {mine,scores}=room.errands!
  const [unsealed,reveal]=useState(false)
  const [confirm,ask]=useState(false)
  const [done,celebrate]=useState(false)
  const me=room.players.find(p=>p.id===room.me)
  const total=scores.find(p=>p.id===room.me)?.total??0
  useEffect(()=>{
    function cover(){
      reveal(false)
      ask(false)
    }
    window.addEventListener('blur',cover)
    document.addEventListener('visibilitychange',cover)
    return ()=>{
      window.removeEventListener('blur',cover)
      document.removeEventListener('visibilitychange',cover)
    }
  },[])
  const canPlay=me&&!me.left&&!me.resting
  const blocked=busy||!!room.pausedMs||room.flow?.kind==='ready'
  return <Modal className="errands" close={close}>
    <ModalTitle>Secret Errands</ModalTitle>
    {!canPlay?<p>Players can take a private challenge on their phones. Completed errands appear here.</p>:
      !mine&&!done&&<p>Complete a private challenge during the party. Keep your card across games or swap it anytime.</p>}
    {canPlay&&<section className="errand-play">
      {mine?<div className="errand-card">
        <div className="errand-kind"><LockKeyhole/>{unsealed?mine.kind:'Private challenge'}</div>
        {unsealed?<>
          <h3>{mine.text}</h3>
          {confirm?<><p>Reveal this challenge and your name to the room?</p>
            <button className="primary" disabled={blocked}
              onClick={()=>action({type:'completeErrand',key:mine.key},()=>{ask(false);celebrate(true);reveal(false)})}>
              <Check/>Reveal to room</button>
            <button className="text-button" onClick={()=>ask(false)}>Not yet</button>
          </>:<>
            <button className="primary" disabled={blocked} onClick={()=>ask(true)}><Check/>I did it</button>
            <div className="errand-links">
              <button className="text-button" disabled={blocked} onClick={()=>action({type:'dealErrand',request:'swap',key:mine.key})}><Shuffle/>Swap</button>
              <button className="text-button" onClick={()=>reveal(false)}><EyeOff/>Hide card</button>
            </div>
          </>}
        </>:<>
          <p>Keep this screen to yourself.</p>
          <button className="secondary" onClick={()=>reveal(true)}><Eye/>Show my errand</button>
          <button className="text-button" disabled={blocked} onClick={()=>action({type:'dealErrand',key:mine.key,request:'leave'},close)}>Give up card</button>
        </>}
      </div>:<div className="errand-card">
        <VenetianMask/>
        {done?<h3 role="status">Errand complete!</h3>:<h3>Play on the side</h3>}
        <p>{done?'You’ve pulled off '+total+(total===1?' errand':' errands')+' tonight.':'Find your card in the top menu during a game.'}</p>
        <button className="primary" disabled={blocked} onClick={()=>action({type:'dealErrand',request:'draw'},()=>{celebrate(false);reveal(!room.hosting)})}>
          {total?'Get another errand':'Get a secret errand'}<ChevronRight/></button>
      </div>}
      <p>{room.pausedMs?'Resume the game to play.':room.flow?.kind==='ready'?'Wait for the game to start.':mine?'Only completed errands are shared.':'Errands have their own score.'}</p>
    </section>}
    <Journal room={room}/>
    <button className="secondary" onClick={close}>Back to {room.phase==='lobby'?'lobby':'game'}</button>
  </Modal>
}

export default function ErrandButton({compact=false,...props}:Props&{compact?:boolean}){
  const {room}=props
  const [open,show]=useState(false)
  const data=room.errands
  // Never cover a new round, a role change or a ready check with a card.
  useEffect(()=>show(false),[room.phase,room.stage,room.round,room.me,room.flow?.kind,room.pausedMs,!!data])
  if(!data||room.display)return null
  const latest=data.recent[0]
  const name=latest&&room.players.find(p=>p.id===latest.id)?.name
  const hint=room.me!=='host'&&data.mine?'Your next challenge is private.':
    name?name+' completed an errand.':room.me==='host'?'Players can pick a challenge on their phones.':'Try a private challenge while you play.'
  return <>
    <button aria-haspopup="dialog" type="button" className={compact?'icon errand-icon':'errand-tile'} title="Secret Errands"
      aria-label={compact?'Secret Errands':'Open Secret Errands'} onClick={()=>show(true)}>
      <VenetianMask/>{compact?<span>Secret Errands</span>:<><span><b>Secret Errands</b><small>{hint}</small></span><ChevronRight/></>}
    </button>
    {open&&createPortal(<ErrandPanel {...props} close={()=>show(false)}/>,document.body)}
  </>
}
