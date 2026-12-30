import {Brain,Check,ChevronDown,Lightbulb,LockKeyhole,Send,Users,X} from 'lucide-react'
import {brainClue,brainGuess,brainHintPoints,brainLimit} from '../../shared/brain.mjs'
import Avatar from '../Avatar'
import type {Props} from '../players'
import type {Room} from '../protocol'
import {useDraft} from './useDraft'
import './same-brain.css'

const nameOf=(room:Room,id:string)=>room.players.find(p=>p.id===id)?.name??'Guest'

function WordEntry({room,action,busy}:Props){
  const [draft,setDraft]=useDraft(room)
  const clue=room.stage==='write'
  const {word,aliases}=room.brain!
  const {text,error}=clue?brainClue(draft,word,aliases):{text:brainGuess(draft),error:undefined}
  const bad=draft.trim()&&!text
  const label=clue?'Send clue':'Lock guess'
  return <form className="brain-form" onSubmit={event=>{
    event.preventDefault()
    if(text&&!busy)action({type:'answer',round:room.round,value:text})
  }}>
    <label htmlFor="brain-entry">{clue?'Give a one-word clue':'What’s the word?'}</label>
    <div><input id="brain-entry" aria-invalid={!!bad} aria-describedby="brain-help" placeholder={clue?'Your clue':'Your guess'}
      value={draft} onChange={event=>setDraft(event.currentTarget.value)}
      autoComplete="off" autoCorrect="off" enterKeyHint="send" maxLength={brainLimit}/>
      <button className="primary" aria-label={label} title={label} disabled={!text||busy}><Send/></button>
    </div>
    <p id="brain-help" aria-live="polite" className={bad?'brain-error':''}>{bad?error??'Type a word to guess.':
      clue?'Keep it secret. Matching clues vanish.':'You only get one guess.'}</p>
  </form>
}

function WaitForClues({room}:{room:Room}){
  const {guesser,category}=room.brain!
  const writers=room.players.filter(p=>p.id!==guesser&&(!p.left||p.answered))
  const count=writers.filter(p=>p.answered).length
  return <>
    <span className="brain-tag"><Brain/>{category}</span>
    <h1>{room.me===guesser?'You’re guessing':nameOf(room,guesser)+' is guessing'}</h1>
    <p>{room.me===guesser?'Your friends are sending clues. You’ll get one guess.':'Send one word on your phone. Matching clues disappear.'}</p>
    <div className="brain-writers">{writers.map(p=><div key={p.id} title={p.name+(p.answered?' sent a clue':' is writing')} className={p.answered?'done':''}>
      <Avatar index={p.avatar} size={46}/>{p.answered&&<Check/>}
    </div>)}</div>
    <p role="status">{count} of {writers.length} clues in</p>
  </>
}

function Write(props:Props){
  const {room}=props
  const {word,guesser}=room.brain!
  if(!word)return <WaitForClues room={room}/>
  return <>
    <span className="brain-tag"><LockKeyhole/>Help {nameOf(room,guesser)} guess</span>
    <h1 className={'brain-word'+(word.length>11?' long':'')}>{word}</h1>
    {room.answer!==undefined?<div className="brain-locked" role="status">
      <b><Check/>You sent “{room.answer}”</b>
      <p>Keep quiet until the guess is in.</p>
    </div>:<WordEntry {...props}/>}
  </>
}

function Solve(props:Props){
  const {room}=props
  const {guesser,kept=[],removed,length,first,category}=room.brain!
  const yourTurn=room.me===guesser
  return <>
    <span className="brain-tag"><Brain/>{category} · {length} letters</span>
    <h1>{yourTurn?'Your turn to guess':nameOf(room,guesser)+' is guessing'}</h1>
    {kept.length?<div className="brain-clues">{kept.map(text=><strong key={text}>{text}</strong>)}</div>:
      <div className="brain-rescue"><b>Every clue matched!</b> First letter <strong>{first?.toUpperCase()}</strong></div>}
    {kept.length>0&&(first?<p className="brain-letter" role="status">Starts with <strong>{first.toUpperCase()}</strong> · {brainHintPoints} points</p>:
      <p>{removed?removed+' matching clues vanished.':'Every clue survived.'}</p>)}
    {yourTurn?<WordEntry {...props}/>:<p className="brain-quiet">Stay quiet. No extra hints!</p>}
    {yourTurn&&!first&&<button className="brain-hint" type="button" disabled={props.busy}
      onClick={()=>props.action({type:'answer',round:room.round,value:0})}>
      <Lightbulb/>Show first letter · −{1000-brainHintPoints} pts
    </button>}
  </>
}

function Report({room}:{room:Room}){
  const {word,guess,groups=[],guesser,hit,hint}=room.brain!
  const person=room.me===guesser?'You':nameOf(room,guesser)
  const removed=groups.filter(g=>g.authors.length>1).reduce((sum,g)=>sum+g.authors.length,0)
  const ordered=room.me==='host'?groups:[...groups].sort((a,b)=>
    Number(b.authors.includes(room.me))-Number(a.authors.includes(room.me))||b.authors.length-a.authors.length)
  const shown=room.me==='host'?ordered.length:4
  const report=(lines:typeof groups)=><div className="brain-report">{lines.map(({text,authors})=><div key={authors[0]}
    className={(authors.length>1?'gone ':'')+(authors.includes(room.me)?'mine ':'')+(text.length>=13?'wide':'')}>
    <strong>{authors.length>1?<><Users/><s>{text}</s></>:text}</strong>
    <span>{authors.map(id=>id===room.me?'You':nameOf(room,id)).join(' · ')}</span>
  </div>)}</div>
  return <>
    <span className={'brain-tag'+(hit?' brain-hit':'')}>{hit?<Check/>:<X/>}
      {hit?person+(hint?' got it with a hint!':' got it!'):guess?person+' guessed “'+guess+'”':groups.length?'No guess this time':'No clues this time'}
    </span>
    <h1 className={'brain-word'+(word!.length>11?' long':'')}>{word}</h1>
    {removed>0&&<p>{removed} matching clues vanished</p>}
    {!!ordered.length&&report(ordered.slice(0,shown))}
    {ordered.length>shown&&<details className="brain-others">
      <summary>More clues <ChevronDown/></summary>{report(ordered.slice(shown))}
    </details>}
  </>
}

export default function SameBrain(props:Props){
  const {room}=props
  return <section className="same-brain">
    {room.phase==='reveal'?<Report room={room}/>:room.stage==='write'?<Write {...props}/>:<Solve {...props}/>}
  </section>
}
