import {ArrowRight, Check, CheckCircle2, LockKeyhole, Users} from 'lucide-react'
import {Face, Voters, type Props} from '../players'
import type {Room, Player} from '../protocol'
import {Hint} from './controls'
import {customerQuestion, pitchIdea, pitchKeyword} from './pitchIdeas'
import {useDisplayPages} from './useDisplayPages'
import './jobs.css'

function PitchHits({room,hits}:{room:Room;hits:Player[]}){
  const {visible,index,pages}=useDisplayPages(room,hits,room.tvDistance?4:6,4000)
  if(!hits.length)return null
  const caption=hits.length===1?'1 correct guess':hits.length+' correct guesses'
  const faces=<div className="pitch-faces">{visible.map(p=><Face key={p.id} player={p} small/>)}</div>
  return room.me!=='host'&&hits.length>3?
    <details className="pitch-hits"><summary>{caption} · +500 each</summary>{faces}</details>:
    <div className="pitch-hits">
      <p>{caption} · +500{hits.length>1&&' each'}{pages>1&&' · '+(index+1)+' / '+pages}</p>
      {faces}
    </div>
}

export default function Jobs({room,busy,action}:Props){
  const seller=room.players.find(p=>p.id===room.featured)!
  const mine=seller.id===room.me
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const locked=room.answer!==undefined
  const respond=(value:number|string)=>action({type:'answer',round:room.round,stage:room.stage,value})
  const open=room.stage==='pitch'&&!reveal
  const [style,opener]=pitchIdea(room)
  const choices=room.choices??[]
  const guesses=choices.map((_,i)=>room.players.filter(p=>room.answers?.[p.id]===i))
  const hits=guesses[room.correct??-1]??[]
  const intro=<div className="pitch-seller"><Face player={seller} small/><span>Seller</span>
    {reveal&&hits.length>0&&<b>+{(hits.length*250).toLocaleString()}</b>}
  </div>
  if(open&&mine)return <section className="sales">
    <div className="pitch-secret">
      <span><LockKeyhole/>Only you see this</span>
      <h1>{room.word?.split(' ').map((word,i)=><span key={i}>{i>0&&' '}{pitchKeyword(word)?<u>{word}</u>:word}</span>)}</h1>
    </div>
    <p>Sell any nearby object as this. Avoid the underlined words.</p>
    <div className="pitch-idea"><b>Try this · {style}</b><q>{opener}</q></div>
    <button className="primary" disabled={busy} onClick={()=>respond('ready')}>Open guesses<ArrowRight/></button>
    <Hint label="Tap when you finish the pitch."/>
  </section>
  if(open)return <section className="sales">
    <img className="pitch-photo" alt="" src="/games/jobs.webp"/>
    {intro}
    <h1>Listen to the pitch</h1>
    <p>What new use does this object have?</p>
    {host?<div className="pitch-idea">Suggested style · <b>{style}</b></div>:
      <div className="pitch-idea"><b>Need a clue? Ask aloud</b><q>{customerQuestion(room)}</q></div>}
    <Hint label="You’ll get three choices after the pitch."/>
  </section>
  const question=reveal?room.stage==='pitch'?'The pitch ended early':
    !host&&!mine&&room.answer===room.correct?'You got it!':
    hits.length?'The real pitch':'Nobody guessed it':
    mine?'Guesses are open':'What’s the pitch?'
  return <section className="sales">
    {intro}
    <h1>{question}</h1>
    <div className="pitch-options">{choices.map((job,i)=>{
      const correct=reveal&&i===room.correct
      const selected=room.answer===i
      return <button key={job} className={'choice'+(correct?' winner':selected?' picked':reveal?' faded':'')}
        onClick={()=>respond(i)} disabled={mine||host||busy||reveal||locked}>
        <span className="letter">{'ABC'[i]}</span><span>{job}</span>
        {reveal?<span className="votes">{correct&&<CheckCircle2 aria-label="Correct"/>}{guesses[i].length}<Users aria-label="votes"/></span>:
          selected&&<Check className="chosen"/>}
        <Voters room={room} value={i}/>
        {selected&&reveal&&<span className="your-choice">Your guess</span>}
      </button>
    })}</div>
    {reveal?<PitchHits room={room} hits={hits}/>:
      <Hint label={mine?'You’ll earn 250 points for each correct guess.':locked?'Guess locked in':host?'Vote on your phones.':'Tap the use you think they’re selling.'} positive={locked}/>}
  </section>
}
