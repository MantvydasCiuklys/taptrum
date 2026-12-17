import { useEffect, useState } from 'react'
import { Eye, EyeOff, Fingerprint, ScanSearch, Sparkles } from 'lucide-react'
import { Face,type Props } from '../players'
import { Prompt } from './controls'
import Choices,{speakersFor} from './Choices'
import {clueOrder,clueTwist,verdict} from './imposterRound'
import './imposter.css'

function RoleCard({room,reminder=false}:Pick<Props,'room'>&{reminder?:boolean}){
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
  const bluffing=room.role==='imposter'
  if(reminder)return <button className="word-reminder secondary" onClick={()=>show(!visible)} aria-pressed={visible}>
    {visible?<><EyeOff/>{bluffing?'Imposter · '+room.category:room.word}</>:<><Eye/>{room.closeWords?'Peek at my word':'Peek at my role'}</>}
  </button>
  return <button className={'role-card'+(visible?' showing':'')} onClick={()=>show(!visible)} aria-pressed={visible}>
    {visible?<><span>{bluffing?'You’re the imposter':room.closeWords?room.category:'Your secret word'}</span><b>{bluffing?room.category:room.word}</b>
      <span>{bluffing?'Blend in. Invent a clue that fits the category.':room.closeWords?'Your word might be the odd one out.':'Describe it without saying the word.'}</span>
      <span><EyeOff/>Tap to hide · Auto-hides in 10s</span></>:<><Fingerprint/><b>{room.closeWords?'Reveal your word':'Reveal your role'}</b><span><Eye/>Tap when nobody’s looking</span></>}
  </button>
}

// A hunch is a bookmark, never a vote. Keep one opaque ID on this phone
// through the switch to voting, with no change to the shared room or score.
const hunchKey='taptrum-imposter-hunch'
function useHunch(room:Props['room']){
  const key=[room.code,room.gameInstance,room.round,room.me].join('.')
  const [suspect,setSuspect]=useState<string>(()=>{
    if(!room.practice&&room.me!=='host'){
      try{
        const saved=JSON.parse(sessionStorage.getItem(hunchKey)??'null')
        if(saved?.key===key&&typeof saved.id==='string')return saved.id
      }catch{}
    }
    return ''
  })
  function mark(id:string){
    const next=id===suspect?'':id
    setSuspect(next)
    try{
      if(next)sessionStorage.setItem(hunchKey,JSON.stringify({key,id:next}))
      else sessionStorage.removeItem(hunchKey)
    }catch{}
  }
  return {suspect,mark}
}

function hunchResult(room:Props['room'],suspect:string,name:string){
  if(suspect===room.imposter)return room.answer===suspect?'You spotted '+name+' before the vote.':'Your first instinct was right about '+name+'.'
  if(room.answer===room.imposter)return 'Good switch! You ruled out '+name+' and found the imposter.'
  return 'Your hunch was '+name+'. They were an insider.'
}

export default function Imposter(props:Props){
  const room={...props.room,speakers:clueOrder(props.room)}
  const host=room.me==='host'
  const speakers=speakersFor(room)
  const turn=speakers.findIndex(p=>p.id===room.me)
  const watching=!host&&turn<0
  const canMark=!host&&!watching&&!room.practice
  const {suspect,mark}=useHunch(room)
  const hunch=canMark?speakers.find(p=>p.id===suspect):undefined
  if(room.phase==='reveal'||(!watching&&room.stage!=='clues'))return <>
    {hunch&&room.phase==='play'&&room.answer===undefined&&<p className="clue-reminder">
      <ScanSearch/>Your hunch was {hunch.name}. Vote below.
    </p>}
    <Choices {...props} room={room}/>
    {canMark&&room.phase==='play'&&room.answer===undefined&&<RoleCard room={room} reminder/>}
    {room.phase==='reveal'&&<div className="clue-verdict">
      <strong>{verdict(room)}</strong>
      {hunch&&room.me!==room.imposter&&room.answer&&<p>{hunchResult(room,suspect,hunch.name)}</p>}
    </div>}
  </>
  const [style,hint]=clueTwist(room)
  const opener=speakers.find(p=>p.connected)
  const previous=turn>0?speakers.slice(0,turn).reverse().find(p=>p.connected):undefined
  const title=room.practice?'You go first':opener?opener.name+' goes first':'Waiting for speakers'
  return <div className="clue-round">
    {watching?<><Prompt title={room.stage==='clues'?'Listen to the clues':'The speakers are voting'} caption="Watching this round"/>
      <p className="lead">Roles were dealt while you were away. {room.round<room.total?'Stay connected to play next round.':'You’ll see the answer after the vote.'}</p>
    </>:host?<><Prompt title={title} caption={'Category · '+room.category}/>
      <p className="lead">{room.closeWords?'One person has a different word. Give one clue each and listen for the odd one out.':'Give one clue each without saying the word.'} {speakers.some(p=>!p.connected)?'Skip anyone offline.':'Discuss, then vote.'}</p>
    </>:<div className="role">
      <RoleCard room={room}/>
      <h2>{previous?'You go after '+previous.name:'You go first'}</h2>
      <p>{room.closeWords?'Give a clue without saying your word. One person has a different word.':'Say one short clue out loud. Discuss after everyone speaks.'}</p>
    </div>}
    {room.stage==='clues'&&<div className="clue-twist">
      <div><Sparkles/><span>Optional twist</span><strong>{style}</strong></div>
      <p>{hint}</p>
    </div>}
    <div className="speaker-order" role="list" aria-label="Clue order">
      {speakers.map((p,i)=>{
        const mine=p.id===room.me
        const face=<><b>{i+1}</b><Face player={p} small/></>
        return <div key={p.id} role="listitem" className={mine?'mine':''}>
          {canMark&&!mine?<button onClick={()=>mark(p.id)} aria-pressed={p.id===suspect} aria-label={'Mark '+p.name+' as your hunch'}>
            {face}{p.id===suspect&&<ScanSearch/>}
          </button>:face}
        </div>
      })}
    </div>
    {canMark&&<p className="clue-hunch" role="status">{hunch?
      <>Private hunch · <strong>{hunch.name}</strong> · Tap again to clear</>:
      'Tap a name to save a private hunch. Vote later.'}</p>}
  </div>
}
