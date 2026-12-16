import { useEffect, useState } from 'react'
import { Eye, EyeOff, Fingerprint } from 'lucide-react'
import { Face,type Props } from '../players'
import { Prompt } from './controls'
import Choices,{speakersFor} from './Choices'

export default function Imposter(props:Props){
  const {room}=props
  const [visible,show]=useState(false)
  useEffect(()=>{
    if(!visible)return
    const hide=()=>show(false)
    if(room.pausedMs||document.hidden){hide();return}
    const handle=window.setTimeout(hide,10000)
    document.addEventListener('visibilitychange',hide)
    window.addEventListener('pagehide',hide)
    window.addEventListener('blur',hide)
    return ()=>{
      window.clearTimeout(handle)
      document.removeEventListener('visibilitychange',hide)
      window.removeEventListener('pagehide',hide)
      window.removeEventListener('blur',hide)
    }
  },[visible,room.pausedMs])
  const host=room.me==='host'
  const bluffing=room.role==='imposter'
  const speakers=speakersFor(room)
  const turn=speakers.findIndex(p=>p.id===room.me)
  const watching=!host&&turn<0
  if(room.phase==='reveal'||(!watching&&room.stage!=='clues')) return <Choices {...props}/>
  return <>
    {watching?<Prompt title={room.stage==='clues'?'Listen to the clues':'The speakers are voting'} caption="Watching this round"/>:
      host?<Prompt title="Give one clue each" caption={'Category · '+room.category}/>:
      <div className="role">
        <p className="kicker">For your eyes only</p>
        <button className={'role-card'+(visible?' showing':'')} onClick={()=>show(!visible)} aria-pressed={visible}>
          {visible?<><span>{bluffing?'You’re the imposter':'Your secret word'}</span><b>{bluffing?room.category:room.word}</b>
            <span>{bluffing?'Blend in. Invent a clue that fits the category.':'Describe it without saying the word.'}</span>
            <span><EyeOff/>Tap to hide · Auto-hides in 10s</span></>:<><Fingerprint/><b>Reveal your role</b><span><Eye/>Tap when nobody’s looking</span></>}
        </button>
        <h2>{turn===0?'You go first':'You’re number '+(turn+1)}</h2>
      </div>}
    <p className="lead">{watching?
      'Roles were dealt while you were away. '+(room.round<room.total?'Stay connected to play next round.':'You’ll see the answer after the vote.'):
      host?'Go in order. Describe the word without saying it. One of you is bluffing.':'Say one short clue out loud. Discuss after everyone has had a turn.'}</p>
    <div className="speaker-order">
      {speakers.map((p,i)=><div key={p.id} className={room.me===p.id?'mine':''}><b>{i+1}</b><Face player={p} small/></div>)}
    </div>
  </>
}
