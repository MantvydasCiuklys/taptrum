import {useState} from 'react'
import {Check, EyeOff, Flame, MessagesSquare, SkipForward, Sparkles, X} from 'lucide-react'
import {Face, type Props} from '../players'
import {Prompt} from './controls'
import {play} from '../sound'
import {dealTwists} from './performTwists'
import './perform.css'

function Recap({cards}:{cards:{word:string;solved:boolean}[]}){
  let run=0,best=0,end=0
  for(const [index,card] of cards.entries()){
    run=card.solved?run+1:0
    if(run>best){
      best=run
      end=index+1
    }
  }
  return <>
    {best>1&&<div className="act-streak"><Flame/>Best streak · {best} in a row</div>}
    <div className="act-log">
      {cards.map((card,i)=><div key={i} className={best>1&&i>=end-best&&i<end?'in-streak':''}>
        {card.solved?<Check aria-label="Solved"/>:<X aria-label="Passed"/>}{card.word}
      </div>)}
    </div>
  </>
}

function PrivateCard({talk,index,word,avoid}:{talk:boolean;index:number;word?:string;avoid?:string[]}){
  const [twists]=useState(()=>dealTwists(talk))
  const [enabled,toggle]=useState(false)
  const cue=twists[(index-1)%twists.length]
  return <>
    <div className="secret-action">
      <span><EyeOff/>Only you see this</span>
      <button type="button" className="act-toggle" role="switch" aria-checked={enabled}
        title="Try a new style on each card" onClick={()=>toggle(!enabled)}>
        <Sparkles/>Twists<i/>
      </button>
    </div>
    <div key={index} className="act-card">
      <span>{talk?'Describe the word':'Act it out without speaking'}</span>
      <h1>{word}</h1>
      {enabled&&<div className="act-twist"><Sparkles/>{cue}</div>}
      {talk&&<div className="off-limits"><strong>Don’t say</strong>
        <div>{avoid?.map(word=><span key={word}>{word}</span>)}</div>
      </div>}
    </div>
  </>
}

export default function Perform({room,busy,action}:Props){
  const actor=room.players.find(p=>p.id===room.performer)
  const mine=room.me===room.performer
  const talk=room.game==='describe'
  const reveal=room.phase==='reveal'
  if(!actor)return null
  const name=mine||room.practice?'You':actor.name
  const verb=mine||room.practice?'are':'is'
  const heading=name+' '+verb+(talk?' giving clues':' acting')
  const description=talk?'Listen for clues and call out your guesses.':'Watch closely and shout out your guesses.'
  const score=<div className="act-stats" aria-live="polite">
    <span key={'solved'+room.solved} className={!reveal&&room.solved?'act-hit':''}><Check/>{room.solved} solved</span>
    <span><SkipForward/>{room.passed} passed</span>
  </div>
  const submit=(solved:boolean)=>{
    if(!busy && room.turnIndex!==undefined)action({type:'perform',round:room.round,turnIndex:room.turnIndex,solved},
      ()=>play(solved?'correct':'tap'))
  }

  if(reveal)return <>
    <Prompt title={name+' got '+room.solved+' right'} caption="Time’s up"/>
    {score}
    {room.performance?.length?<Recap cards={room.performance}/>:<p className="phone-help">No prompts completed.</p>}
  </>

  if(!mine)return <>
    <div className="performer"><Face player={actor}/></div>
    <Prompt title={heading} caption={'Card '+room.turnIndex+' · '+(talk?'Guess the secret word':'Guess the action')}/>
    <div className="out-loud"><MessagesSquare/>{description}</div>
    {score}
  </>
  return <>
    <PrivateCard talk={talk} index={room.turnIndex??1} word={room.word} avoid={room.avoid}/>
    <div className="perform-actions">
      <button className="secondary" disabled={busy} onClick={()=>submit(false)}><SkipForward/>Pass</button>
      <button className="primary" disabled={busy} onClick={()=>submit(true)}><Check/>Got it</button>
    </div>
    {score}
    {!room.practice&&<p className="phone-help">Tap Got it as soon as someone guesses correctly.</p>}
  </>
}
