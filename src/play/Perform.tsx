import {Check, EyeOff, MessagesSquare, SkipForward, X} from 'lucide-react'
import {Face, type Props} from '../players'
import {Prompt} from './controls'
import {play} from '../sound'
import './perform.css'

export default function Perform({room,busy,action}:Props){
  const actor=room.players.find(p=>p.id===room.performer)
  const mine=room.me===room.performer
  const talk=room.game==='describe'
  const reveal=room.phase==='reveal'
  if(!actor)return null
  const name=mine||room.practice?'You':actor.name
  const verb=mine||room.practice?'are':'is'
  const heading=name+' '+verb+(talk?' giving clues':' acting')
  const description=talk?'Say your guesses out loud. Listen for clues.':'Watch closely and shout out your guesses.'
  const score=<div className="act-stats">
    <span><Check/>{room.solved} solved</span><span><SkipForward/>{room.passed} passed</span>
  </div>
  const submit=(solved:boolean)=>{
    if(!busy && room.turnIndex!==undefined)action({type:'perform',round:room.round,turnIndex:room.turnIndex,solved},
      ()=>play(solved?'correct':'tap'))
  }

  if(reveal)return <>
    <Prompt title={name+' got '+room.solved+' right'} caption="Time’s up"/>
    {score}
    {room.performance?.length?<div className="act-log">
      {room.performance.map((card,i)=><div key={i}>
        {card.solved?<Check aria-label="Solved"/>:<X aria-label="Passed"/>}{card.word}
      </div>)}
    </div>:<p className="phone-help">No prompts completed.</p>}
  </>

  if(!mine)return <>
    <div className="performer"><Face player={actor}/></div>
    <Prompt title={heading} caption={talk?'Guess the secret word':'Guess the action'}/>
    <div className="out-loud"><MessagesSquare/>{description}</div>
    {score}
  </>
  return <>
    <div className="secret-action"><EyeOff/>Only you see this</div>
    <div key={room.turnIndex} className="act-card">
      <span>{talk?'Describe the word':'Act it out without speaking'}</span>
      <h1>{room.word}</h1>
      {talk&&<div className="off-limits"><strong>Don’t say</strong>
        <div>{room.avoid?.map(word=><span key={word}>{word}</span>)}</div>
      </div>}
    </div>
    <div className="perform-actions">
      <button className="secondary" disabled={busy} onClick={()=>submit(false)}><SkipForward/>Pass</button>
      <button className="primary" disabled={busy} onClick={()=>submit(true)}><Check/>Got it</button>
    </div>
    {score}
    <p className="phone-help">Tap Got it as soon as someone guesses correctly.</p>
  </>
}
