import {useEffect, useState} from 'react'
import {CheckCircle2, Lightbulb, NotebookPen, Trophy, Undo2, Users} from 'lucide-react'
import {clueOffer, clueWaitMs, unaidedBonus} from '../../shared/hints.mjs'
import {extensionMs} from '../../shared/timing.mjs'
import {Face,type Props} from '../players'
import {Modal,ModalTitle} from '../Dialog'
import type {Room} from '../protocol'
import {useDisplayPages} from './useDisplayPages'
import {duration} from './round'
import {useDialogClock} from './TurnBoard'
import {conversation,fallbackQuestions} from './identityQuestions'
import {GuessForm, Prompt} from './controls'
import './identity.css'

type Notes={next:number; replies:[number,boolean][]}
const storage='taptrum-identity-notes'

function readNotes(room:Room,key:string,size:number):Notes{
  // Only this tab keeps the question numbers and spoken yes/no replies.
  // No name or part of a guess needs to be written to storage.
  try{
    const saved=JSON.parse(sessionStorage.getItem(storage)??'null')
    const valid=(i:number)=>Number.isInteger(i)&&i>=0&&i<size
    if(saved?.key===key&&valid(saved.next)&&Array.isArray(saved.replies)&&saved.replies.length<=size&&
      saved.replies.every(([i,yes]:[number,boolean])=>valid(i)&&typeof yes==='boolean'))return saved
  }catch{}
  // Alternate between a broad starter and a more specific question.
  const seed=Array.from(room.me+(room.gameInstance??'')).reduce((n,c)=>n+c.charCodeAt(0),room.round)
  return {next:seed%2?0:3+seed%(size-3),replies:[]}
}

function Notebook({room,compact}:{room:Room;compact:boolean}){
  const questions=conversation[room.category??'']??fallbackQuestions
  const key=[room.code,room.me,room.gameInstance,room.round,room.replacement].join('.')
  const [open,show]=useState(false)
  const [{next,replies},setNotes]=useState(()=>readNotes(room,key,questions.length))
  const clock=useDialogClock(room)
  const complete=replies.length===questions.length
  function save(notes:Notes){
    setNotes(notes)
    try{sessionStorage.setItem(storage,JSON.stringify({...notes,key}))}catch{}
  }
  function advance(yes?:boolean){
    const entries=[...replies]
    if(yes!==undefined)entries.unshift([next,yes])
    // Follow a broad question with the matching branch. Leave skipped
    // ideas in circulation, but never repeat an answer on the page.
    const start=next===0&&yes===false?2:next+1
    const order=questions.map((_,i)=>(start+i)%questions.length)
    const asked=new Set(entries.map(([index])=>index))
    save({next:order.find(i=>!asked.has(i))??0,replies:entries})
  }
  return <>
    <button type="button" className={'identity-ask'+(compact||complete?' compact':'')} aria-haspopup="dialog"
      onClick={()=>show(true)}>
      <span><NotebookPen/>{replies.length?`My notes · ${replies.length}`:compact?'Ask a friend':'Ask out loud'}</span>
      {!compact&&!complete&&<strong>“{questions[next]}”</strong>}
      {!compact&&!replies.length&&<small>Note a reply or skip</small>}
    </button>
    {open&&!room.pausedMs&&<Modal pinned className="identity-notebook" close={()=>show(false)} tools={clock}>
      <ModalTitle>My notes</ModalTitle>
      {complete?<p>Try a guess or make up a question of your own.</p>:<>
        <p>Ask a friend out loud. Your notes are private and cost no points.</p>
        <h3 aria-live="polite">{questions[next]}</h3>
        <div className="identity-reply" role="group" aria-label="Your friend’s reply">
          <button type="button" className="secondary" onClick={()=>advance(true)}>Yes</button>
          <button type="button" className="secondary" onClick={()=>advance(false)}>No</button>
          {replies.length+1<questions.length&&<button type="button" className="text-button" onClick={()=>advance()}>Skip</button>}
        </div>
      </>}
      <button type="button" className="text-button identity-return" onClick={()=>show(false)}>Back to my guess</button>
      {replies.length>0&&<ol>
        {replies.map(([index,yes],i)=><li key={index}>
          <b className={yes?'yes':''}>{yes?'Yes':'No'}</b>
          <span>{questions[index]}</span>
          {!i&&<button type="button" aria-label="Undo last reply" title="Undo last reply" className="icon"
            onClick={()=>save({next:index,replies:replies.slice(1)})}><Undo2/></button>}
        </li>)}
      </ol>}
    </Modal>}
  </>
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
    {open&&!room.pausedMs&&<Modal pinned className="identity-details" close={()=>show(false)}>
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
      {room.practice?!clues.length&&<p className="clue-intro">In a live game, ask friends yes-or-no questions out loud.</p>:
        <Notebook room={room} compact={!!clues.length}/>}
      <div className="clue-list">
        {clues.map((text,index)=><div key={index}><b>{index+1}</b>{text}</div>)}
        {clues.length<count&&<ClueButton {...props}/>}
      </div>
    </div>
    <div className="identity-entry">
      {!room.accuracyOnly&&!clues.length&&<p className="clue-bonus">Solve without clues for +{unaidedBonus} extra</p>}
      {!!room.clueSpent&&<p className="clue-summary">Early clues · −{room.clueSpent} from a correct guess</p>}
      <GuessForm {...props} names/>
    </div>
  </div>
}
