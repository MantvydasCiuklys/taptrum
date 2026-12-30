import {useState} from 'react'
import {Check, EyeOff, Gavel, OctagonX, Flame, MessagesSquare, SkipForward, Sparkles, X} from 'lucide-react'
import {Face, type Props} from '../players'
import type {Room} from '../protocol'
import {Prompt} from './controls'
import {play} from '../sound'
import {dealTwists} from './performTwists'
import TurnBoard from './TurnBoard'
import './perform.css'

function Recap({cards,players}:{cards:NonNullable<Room['performance']>;players:Room['players']}){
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
        {card.solved?<Check aria-label="Solved"/>:card.foul?<OctagonX className="act-foul" aria-label="Buzzed"/>:<X aria-label="Passed"/>}<span className="act-word">{card.word}</span>
        {card.foul&&<span className="guessed-by">Slipped up</span>}
        {card.guesser&&<span className="guessed-by">{players.find(p=>p.id===card.guesser)?.name}</span>}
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
      <span><EyeOff/>Keep this hidden</span>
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

function Referee({room,busy,action,name}:Props&{name:string}){
  return <>
    <div className="secret-action"><span><Gavel/>You’re the referee</span><span><EyeOff/>Keep this hidden</span></div>
    <div key={room.turnIndex} className="act-card">
      <span>{name} can’t say these</span>
      <h1>{room.word}</h1>
      <div className="off-limits"><div>{room.avoid?.map(word=><span key={word}>{word}</span>)}</div></div>
    </div>
    <button className="primary call-foul" disabled={busy}
      onClick={()=>action({type:'foul',round:room.round,turnIndex:room.turnIndex!},()=>play('wrong'))}><OctagonX/>Buzz a slip</button>
    <p className="phone-help">Buzz if you hear the word or a banned word. The card is skipped. You sit out the guessing this turn.</p>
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
  const referee=room.players.find(p=>p.id===room.referee)
  const guessers=room.players.filter(p=>p!==actor&&p!==referee&&!p.left)
  const submit=(solved:boolean,guesser?:string)=>{
    if(!busy && room.turnIndex!==undefined)action({type:'perform',round:room.round,turnIndex:room.turnIndex,solved,guesser},
      ()=>play(solved?'correct':'tap'))
  }

  if(reveal)return <>
    <Prompt title={name+' got '+room.solved+' right'} caption={room.performanceFinished?'All cards played':'Time’s up'}/>
    {score}
    {room.performance?.length?<Recap cards={room.performance} players={room.players}/>:<p className="phone-help">No prompts completed.</p>}
  </>

  if(!mine&&referee?.id===room.me)return <><Referee room={room} busy={busy} action={action} name={actor.name}/>{score}</>
  if(!mine)return <>
    <div className="performer"><Face player={actor}/></div>
    <Prompt title={heading} caption={'Card '+room.turnIndex+' · '+(talk?'Guess the secret word':'Guess the action')}/>
    <div className="out-loud"><MessagesSquare/>{description}</div>
    {referee&&<p className="act-referee"><Gavel/>{referee.name} is listening for banned words</p>}
    {room.me==='host'&&!room.practice?<TurnBoard room={room} scored="solved"/>:score}
  </>
  return <>
    <PrivateCard talk={talk} index={room.turnIndex??1} word={room.word} avoid={room.avoid}/>
    <div className={guessers.length>6?'who-got-it crowd':'who-got-it'} role="group" aria-label="Who got it?">
      <strong><Check/>Who got it?</strong>
      <div>{guessers.map(p=><button className="secondary" key={p.id} disabled={busy}
        aria-label={p.name+' got it'} onClick={()=>submit(true,p.id)}><Face player={p} small/></button>)}</div>
      <button className="secondary pass-card" disabled={busy} onClick={()=>submit(false)}><SkipForward/>Pass</button>
    </div>
    {score}
  </>
}
