import {useId,useRef,useState} from 'react'
import {Brain,Check,ChevronDown,Lightbulb,LockKeyhole,Send,Users,X} from 'lucide-react'
import {brainPair,brainGuess,brainHintPoints,brainLimit} from '../../shared/brain.mjs'
import Avatar from '../Avatar'
import type {Props} from '../players'
import type {Room} from '../protocol'
import {useDraft} from './useDraft'
import {useDisplayPages} from './useDisplayPages'
import {useLastCall} from './useLastCall'
import './same-brain.css'

const nameOf=(room:Room,id:string)=>room.players.find(p=>p.id===id)?.name??'Guest'

function PairEntry({room,action,busy}:Props){
  const [draft,setDraft]=useDraft(room)
  const [left='',right='']=draft.split('\n')
  const {word,aliases}=room.brain!
  const {texts,field,error}=brainPair(left,right,word,aliases)
  const invalid=(field===1?left:right).trim()?field:undefined
  const next=useRef<HTMLInputElement>(null)
  const help=useId()
  function send(){
    if(texts&&!busy)action({type:'answer',round:room.round,value:texts[0],second:texts[1]})
  }
  useLastCall(room,false,send)
  return <form className="brain-form brain-pair" onSubmit={event=>{event.preventDefault();send()}}>
    <fieldset>
      <legend>Write two one-word clues</legend>
      <p>Think alike. Only clues that match someone else’s get through.</p>
      <div>
        <input aria-label="First clue" aria-invalid={invalid===1} aria-describedby={help} placeholder="First clue"
          value={left} onChange={event=>setDraft(event.currentTarget.value+'\n'+right)}
          autoComplete="off" autoCorrect="off" enterKeyHint="next" maxLength={brainLimit}
          onKeyDown={event=>{
            if(event.key==='Enter'&&!event.nativeEvent.isComposing){event.preventDefault();next.current?.focus()}
          }}/>
        <input ref={next} aria-label="Second clue" aria-invalid={invalid===2} aria-describedby={help} placeholder="Second clue"
          value={right} onChange={event=>setDraft(left+'\n'+event.currentTarget.value)}
          autoComplete="off" autoCorrect="off" enterKeyHint="send" maxLength={brainLimit}/>
      </div>
    </fieldset>
    <p id={help} aria-live="polite" className={invalid?'brain-error':''}>
      {invalid?error:'Two valid clues send automatically when time runs out.'}
    </p>
    <button className="primary" disabled={!texts||busy}>Send clues <Send/></button>
  </form>
}

function GuessEntry({room,action,busy}:Props){
  const [draft,setDraft]=useDraft(room)
  const text=brainGuess(draft)
  const bad=!!draft.trim()&&!text
  const help=useId()
  return <form className="brain-form" onSubmit={event=>{
    event.preventDefault()
    if(text&&!busy)action({type:'answer',round:room.round,value:text})
  }}>
    <label htmlFor="brain-guess">What’s the word?</label>
    <div><input id="brain-guess" aria-invalid={bad} aria-describedby={help} placeholder="Your guess"
      value={draft} onChange={event=>setDraft(event.currentTarget.value)}
      autoComplete="off" autoCorrect="off" enterKeyHint="send" maxLength={brainLimit}/>
      <button className="primary" aria-label="Lock guess" title="Lock guess" disabled={!text||busy}><Send/></button>
    </div>
    <p id={help} aria-live="polite" className={bad?'brain-error':''}>{bad?'Type a word to guess.':'You only get one guess.'}</p>
  </form>
}

type Prediction={call?:number;predict:(value?:number)=>void}

function WaitForClues({room,call,predict}:{room:Room}&Prediction){
  const {guesser,category}=room.brain!
  const writers=room.players.filter(p=>p.id!==guesser&&(!p.left||p.answered))
  const count=writers.filter(p=>p.answered).length
  return <>
    <span className="brain-tag"><Brain/>{category}</span>
    <h1>{room.me===guesser?'You’re guessing':nameOf(room,guesser)+' is guessing'}</h1>
    <p>{room.me===guesser?'You’ll see the clues your friends have in common. You get one guess.':'Send two one-word clues. Matching clues get through.'}</p>
    <div className="brain-writers">{writers.map(p=><div key={p.id} title={p.name+(p.answered?' sent clues':' is writing')} className={p.answered?'done':''}>
      <Avatar index={p.avatar} size={46}/>{p.answered&&<Check/>}
    </div>)}</div>
    <p role="status">{count} of {writers.length} writers ready</p>
    {room.me===guesser&&!room.practice&&<div className="brain-call" role="group" aria-label="Private prediction">
      <p>Just for fun · How many clues will match?</p>
      <div>{[0,1,2].map(n=><button key={n} type="button" aria-pressed={call===n}
        onClick={()=>predict(call===n?undefined:n)}>{n===2&&writers.length>2?'2+':n}</button>)}</div>
    </div>}
  </>
}

function Write(props:Props&Prediction){
  const {room}=props
  const {word,guesser}=room.brain!
  if(!word)return <WaitForClues room={room} call={props.call} predict={props.predict}/>
  return <>
    <span className="brain-tag"><LockKeyhole/>Help {nameOf(room,guesser)} guess</span>
    <h1 className={'brain-word'+(word.length>11?' long':'')}>{word}</h1>
    {room.answer!==undefined?<div className="brain-locked">
      <b><Check/>{room.answer}</b>
      <p role="status">Clues sent. Keep quiet until the guess is in.</p>
    </div>:<PairEntry {...props}/>}
  </>
}

function Solve(props:Props&{call?:number}){
  const {room}=props
  const {guesser,kept=[],rescue,length,first,category,mine}=room.brain!
  const yourTurn=room.me===guesser
  const called=yourTurn&&props.call===Math.min(2,rescue?0:kept.length)
  const contribution=!mine?'':!mine.length?'None of your clues got through. ':
    rescue?'Your clue slipped through! ':mine.length===2?'Both of your clues matched! ':'One of your clues matched! '
  return <>
    <span className="brain-tag"><Brain/>{category} · {length} letters</span>
    <h1>{yourTurn?'Your turn to guess':nameOf(room,guesser)+' is guessing'}</h1>
    <p>{rescue?'No matches. One random clue slipped through.':kept.length===1?'One clue matched.':kept.length+' clues matched.'}
      {called&&' You called it!'}</p>
    <div className="brain-clues">{kept.map(text=><strong key={text} className={mine?.includes(text)?'mine':''}>{text}</strong>)}</div>
    {first&&<p className="brain-letter" role="status">Starts with <strong>{first.toUpperCase()}</strong> · {brainHintPoints} points</p>}
    {yourTurn?<GuessEntry {...props}/>:<p className="brain-quiet">{contribution}Stay quiet until the guess is in.</p>}
    {yourTurn&&!first&&<button className="brain-hint" type="button" disabled={props.busy}
      onClick={()=>props.action({type:'answer',round:room.round,value:0})}>
      <Lightbulb/>Show first letter · −{1000-brainHintPoints} pts
    </button>}
  </>
}

function Report({room}:{room:Room}){
  const {word,guess,groups=[],guesser,hit,hint,rescue,kept}=room.brain!
  const person=room.me===guesser?'You':nameOf(room,guesser)
  const matches=groups.filter(g=>g.authors.length>1).length
  const ordered=[...groups].sort((a,b)=>
    Number(b.authors.includes(room.me))-Number(a.authors.includes(room.me))||b.authors.length-a.authors.length)
  const {visible,index,pages}=useDisplayPages(room,ordered,room.tvDistance?4:6,3200)
  const shown=room.me==='host'?visible.length:4
  const report=(lines:typeof groups)=><div className="brain-report">{lines.map(({text,authors})=>{
    const names=authors.map(id=>id===room.me?'You':nameOf(room,id)).join(' · ')
    const matched=authors.length>1
    const saved=rescue&&kept?.[0]===text
    return <div key={text}
      className={(matched?'paired ':'')+(authors.includes(room.me)?'mine ':'')+(text.length>=13?'wide':'')}>
      <strong>{matched?<Users aria-label="Matched"/>:saved?<Lightbulb aria-label="Random clue"/>:null}{text}</strong>
      <span title={names}>{room.display&&authors.length>3?authors.length+' writers':names}</span>
    </div>
  })}</div>
  return <>
    <span className={'brain-tag'+(hit?' brain-hit':'')}>{hit?<Check/>:<X/>}
      {hit?person+(hint?' got it with a hint!':' got it!'):guess?person+' guessed “'+guess+'”':groups.length?'No guess this time':'No clues this time'}
    </span>
    <h1 className={'brain-word'+(word!.length>11?' long':'')}>{word}</h1>
    {!!groups.length&&<p>
      {rescue?'Random clue · '+kept?.[0]:matches+(matches===1?' matching clue':' matching clues')+(hit?' · +500 per match':'')}
      {pages>1&&' · '+(index+1)+' / '+pages}
    </p>}
    {!!visible.length&&report(visible.slice(0,shown))}
    {visible.length>shown&&<details className="brain-others">
      <summary>More clues <ChevronDown/></summary>{report(visible.slice(shown))}
    </details>}
  </>
}

export default function SameBrain(props:Props){
  const {room}=props
  const [call,predict]=useState<number>()
  return <section className="same-brain">
    {room.phase==='reveal'?<Report room={room}/>:room.stage==='write'?
      <Write {...props} call={call} predict={predict}/>:<Solve {...props} call={call}/>}
  </section>
}
