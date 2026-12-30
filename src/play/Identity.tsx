import {useEffect, useState} from 'react'
import {CheckCircle2, Lightbulb, Trophy, Users} from 'lucide-react'
import {clueOffer, clueWaitMs, unaidedBonus} from '../../shared/hints.mjs'
import {extensionMs} from '../../shared/timing.mjs'
import {Face,type Props} from '../players'
import {Modal,ModalTitle} from '../Dialog'
import type {Room} from '../protocol'
import {useDisplayPages} from './useDisplayPages'
import {duration} from './round'
import {GuessForm, Prompt} from './controls'
import './identity.css'

const questions:Record<string,string>={
  Animals:'Do I live in water?',
  Jobs:'Do I wear a uniform?',
  'Bands & Duos':'Did we form before 2000?',
  Music:'Am I known for playing an instrument?',
  'Historical Figures':'Was I alive in the 1900s?',
  'Writers & Artists':'Did I write books?',
  'Scientists & Inventors':'Did I invent something people still use?',
  'Film Directors':'Have I directed an animated movie?',
  'Movie Celebrities':'Have I won an Oscar?',
  'TV Stars':'Am I known for a comedy series?',
  NBA:'Have I played for the Lakers?',
  Olympians:'Do I compete in winter sports?',
  Sports:'Do I play a team sport?',
  Football:'Have I played in a World Cup final?',
  Folklore:'Do I have magical powers?',
  Literature:'Am I human?',
  Myths:'Am I a god?',
}

function Identities({room,helping=false}:{room:Room;helping?:boolean}){
  const [open,show]=useState(false)
  const reveal=room.phase==='reveal'
  const people=room.players.filter(p=>!p.left&&(reveal||p.id!==room.me)&&(!helping||!p.answered))
  const rows=<div className="identity-list">{people.map(p=><div key={p.id} className={reveal&&p.answered?'winner':''}>
    <Face player={p} small me={room.me}/>
    <b>{room.identities?.[p.id]}{reveal&&!p.answered&&<small className="unsolved">Unsolved</small>}{reveal&&room.unaided?.includes(p.id)&&<small>No clues +{unaidedBonus}</small>}</b>
  </div>)}</div>
  if(helping)return people.length?<section className="identity-helpers">
    <h2>Still guessing</h2>
    <p>Answer their questions with yes or no. Keep the names secret.</p>
    {rows}
  </section>:null
  if(reveal&&people.length<=4)return rows
  if(!people.length)return null
  return <>
    <button className="identity-roster text-button" aria-haspopup="dialog" aria-label={reveal?undefined:'See friends’ identities'} onClick={()=>show(true)}>
      <Users/>{reveal?'See all identities':'Friends’ cards'}
    </button>
    {open&&<Modal pinned className="identity-details" close={()=>show(false)}>
      <ModalTitle>{reveal?'All identities':'Friends’ identities'}</ModalTitle>
      {!reveal&&<p>Answer your friends’ questions without saying their names.</p>}
      {rows}
    </Modal>}
  </>
}

function IdentityScores({room}:{room:Room}){
  const scores=room.players.filter(p=>!p.left).sort((a,b)=>b.score-a.score)
  const {visible,index,pages}=useDisplayPages(room,scores,room.tvDistance?6:12,3900)
  return <>
    <div className="identity-scores">
      {visible.map(p=><div key={p.id}>
        <Face player={p} small me={room.me}/>
        <strong>{p.score.toLocaleString()}</strong>
        <b>{room.identities?.[p.id]}</b>
        <small className={p.answered?'earned-round':''}>{p.answered?'+'+p.gain.toLocaleString():'Unsolved'}</small>
        {room.unaided?.includes(p.id)&&<span>No clues · +{unaidedBonus} included</span>}
      </div>)}
    </div>
    {pages>1&&<p className="score-index">Scores · {index+1} / {pages}</p>}
  </>
}

function ClueButton({room,busy,action}:Props){
  const opened=room.clues?.length??0
  const total=duration(room)*1000
  const originalTime=(room.pausedMs??room.endAt-room.serverNow)-room.extensions*extensionMs
  const [remaining,setRemaining]=useState(originalTime)
  const {cost,wait}=clueOffer(total,remaining,opened,room.accuracyOnly)
  useEffect(()=>{
    if(room.pausedMs||room.accuracyOnly)return
    // A practice round keeps the same local clock throughout, with no
    // new server snapshot when the previous clue opens.
    const deadline=room.practice?room.endAt:Date.now()+originalTime
    let handle:number
    function tick(){
      const left=deadline-Date.now()
      setRemaining(left)
      const unpaid=clueWaitMs(total,left,opened)
      if(unpaid>0)handle=window.setTimeout(tick,unpaid%1000||1000)
    }
    tick()
    return ()=>window.clearTimeout(handle)
  },[room.endAt,room.pausedMs,room.accuracyOnly,room.practice,originalTime,opened,total])
  return <button className="clue-offer secondary" disabled={busy||!!room.pausedMs}
    onClick={()=>action({type:'openClue',round:room.round,index:opened,cost})}>
    <Lightbulb/><strong>Clue {opened+1} of {room.clueCount}</strong>
    <span>{cost?'−'+cost+' points':'Free'}{wait>0&&<small>Free in {wait}s</small>}</span>
  </button>
}

export default function Identity(props:Props){
  const {room}=props
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const solved=room.players.find(p=>p.id===room.me)?.answered
  const clues=room.clues??[]
  const count=room.clueCount??clues.length
  const first=room.players.find(p=>p.id===room.first)
  if(host||reveal) return <>
    <Prompt title={reveal?host?'Identities & scores':'You were '+room.identities?.[room.me]:'Guess your identity'} caption={reveal?host?'Round complete':solved?'You got it!':'Time’s up':room.topics?.length===1?room.topics[0]:room.accuracyOnly?'Accuracy only':'Race to solve'}/>
    {!reveal&&<p className="lead">Ask yes-or-no questions out loud. Guess your name on your phone. {!room.accuracyOnly?'Solve without opening a clue for +'+unaidedBonus+'.':'Open clues whenever you like.'}</p>}
    {first&&<div className="first-place"><Trophy/>{first.name} guessed first <span>+300</span></div>}
    {reveal&&!host&&!!room.clueSpent&&solved&&<p className="clue-summary">Early clues · −{room.clueSpent} points</p>}
    {reveal&&!host&&room.unaided?.includes(room.me)&&<p className="clue-bonus">No clues · +{unaidedBonus}</p>}
    {reveal?host?<IdentityScores room={room}/>:<Identities room={room}/>:<div className="identity-list">
      {room.players.filter(p=>!p.left).map(p=><div key={p.id}>
        <Face player={p} small me={room.me}/>
        {p.answered?<CheckCircle2 aria-label="Solved"/>:<span>Guessing</span>}
      </div>)}
    </div>}
  </>
  if(solved)return <>
    <GuessForm {...props} names/>
    {room.first===room.me&&<p className="clue-bonus">First to solve · +300</p>}
    {!room.accuracyOnly&&!clues.length&&<p className="clue-bonus">No clues · +{unaidedBonus}</p>}
    {!!room.clueSpent&&<p className="clue-summary">Early clues · −{room.clueSpent} points</p>}
    <Identities room={room} helping/>
  </>
  return <div className="identity-round">
    <div className="identity-controls">
      <h1>{room.category||'Who am I?'}</h1>
      <Identities room={room}/>
    </div>
    <div className="identity-help">
      {!clues.length&&<p className="clue-intro">Ask a friend a yes-or-no question. Try “{questions[room.category??'']??'Am I alive?'}”</p>}
      <div className="clue-list">
        {clues.map((text,index)=><div key={index}><b>{index+1}</b>{text}</div>)}
        {clues.length<count&&<ClueButton {...props}/>}
      </div>
    </div>
    <div className="identity-entry">
      {!room.accuracyOnly&&!clues.length&&<p className="clue-bonus">Solve without clues for +{unaidedBonus} extra</p>}
      {!!room.clueSpent&&<p className="clue-summary">Early clues · −{room.clueSpent} from a correct guess</p>}
      <GuessForm {...props} names/>
      {clues.length>0&&<p className="phone-help">Ask a yes-or-no question out loud for help.</p>}
    </div>
  </div>
}
