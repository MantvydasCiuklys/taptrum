import { useState } from 'react'
import {usePeek} from './usePeek'
import {useDraft} from './useDraft'
import { Eye, EyeOff, Fingerprint, ScanSearch, Sparkles } from 'lucide-react'
import { Face,type Props } from '../players'
import { Prompt } from './controls'
import Choices,{speakersFor} from './Choices'
import {clueOrder,clueTwist,verdict} from './imposterRound'
import './imposter.css'

function RoleCard({room,reminder=false}:Pick<Props,'room'>&{reminder?:boolean}){
  const [visible,show]=usePeek(room.pausedMs)
  const bluffing=room.role==='imposter'
  const ally=room.players.find(p=>p.id===room.partner)
  if(reminder)return <button className="word-reminder secondary" onClick={()=>show(!visible)} aria-pressed={visible}>
    {visible?<><EyeOff/>{bluffing?'Imposter · '+room.category+(ally?' · With '+ally.name:''):room.word}</>:<><Eye/>{room.closeWords?'Peek at my word':'Peek at my role'}</>}
  </button>
  return <button className={'role-card'+(visible?' showing':'')} onClick={()=>show(!visible)} aria-pressed={visible}>
    {visible?<><span>{ally?'You and '+ally.name+' are the imposters':bluffing?'You’re the imposter':room.closeWords?room.category:'Your secret word'}</span><b>{bluffing?room.category:room.word}</b>
      <span>{ally?'Cover for each other. Invent a clue.':bluffing?'Blend in. Invent a clue that fits the category.':room.closeWords?'Your word might be the odd one out.':'Describe it without saying the word.'}</span>
      <span><EyeOff/>Tap to hide · Auto-hides in 10s</span></>:<><Fingerprint/><b>{room.closeWords?'Reveal your word':'Reveal your role'}</b><span><Eye/>Tap when nobody’s looking</span></>}
  </button>
}

function LastGuess({room,busy,action}:Props){
  const [guess,setGuess]=useDraft(room)
  const mine=room.accused===room.me
  const name=room.practice?'The imposter':room.players.find(p=>p.id===room.accused)?.name
  return <section className="imposter-steal">
    <Prompt title={mine?'Guess the secret word':name+' gets one last guess'} caption={'Caught · '+room.category}/>
    {mine?<><p>Think back to the clues. Get it right to steal the round{room.duo?' for both of you':''}.</p>
      <form className="guess" onSubmit={event=>{
        event.preventDefault()
        if(!busy&&guess.trim())action({type:'steal',round:room.round,value:guess.trim()})
      }}>
        <input aria-label="Secret word" placeholder="Your only guess" value={guess} onChange={event=>setGuess(event.target.value)}
          autoComplete="off" autoCorrect="off" enterKeyHint="send" maxLength={60}/>
        <button className="primary" disabled={busy||!guess.trim()}>Steal</button>
      </form></>:<p>Keep quiet! A correct guess {room.duo?'wins the round for both imposters.':'steals the round for the imposter.'}</p>}
  </section>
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
  if(suspect===room.imposter||suspect===room.accomplice)return room.answer===suspect?'You spotted '+name+' before the vote.':'Your first instinct was right about '+name+'.'
  if(room.answer===room.imposter||room.answer===room.accomplice)return 'Good switch! You ruled out '+name+' and found an imposter.'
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
  const [allVotes,showAll]=useState(false)
  // Keep the entire ballot during voting. On a crowded phone reveal, show
  // both imposters and every vote first, with zero-vote insiders one tap away.
  const tallies=!host&&room.phase==='reveal'&&speakers.length>5?
    room.speakers.filter(id=>id===room.imposter||id===room.accomplice||Object.values(room.answers??{}).includes(id)):
    room.speakers
  const omitted=speakers.length-tallies.length
  if(room.phase==='play'&&room.stage==='steal')return <LastGuess {...props}/>
  if(room.phase==='reveal'||(!watching&&room.stage!=='clues'))return <>
    {hunch&&room.phase==='play'&&room.answer===undefined&&<p className="clue-reminder">
      <ScanSearch/>Your hunch was {hunch.name}. Vote below.
    </p>}
    <Choices {...props} room={!allVotes&&omitted>0?{...room,speakers:tallies}:room}/>
    {canMark&&room.phase==='play'&&room.answer===undefined&&<RoleCard room={room} reminder/>}
    {room.phase==='reveal'&&<div className="clue-verdict" role="status">
      <strong>{verdict(room)}</strong>
      {hunch&&room.me!==room.imposter&&room.me!==room.accomplice&&room.answer&&<p>{hunchResult(room,suspect,hunch.name)}</p>}
      {omitted>0&&<button className="text-button imposter-tallies" aria-expanded={allVotes} onClick={()=>showAll(v=>!v)}>
        {allVotes?'Hide players with no votes':'Show '+omitted+(omitted===1?' player':' players')+' with no votes'}
      </button>}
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
      <p className="lead">{room.closeWords?'One person has a different word. Give one clue each and listen for the odd one out.':room.duo?'Two imposters are working together. Give one clue each. Catch either one.':'Give one clue each without saying the word.'} {speakers.some(p=>!p.connected)?'Skip anyone offline.':'Discuss, then vote.'}</p>
    </>:<div className="role">
      <RoleCard room={room}/>
      <h2>{previous?'You go after '+previous.name:'You go first'}</h2>
      <p>{room.closeWords?'Give a clue without saying your word. One person has a different word.':room.duo?'Two imposters. Give one clue each, then vote for one suspect.':'Say one short clue out loud. Discuss after everyone speaks.'}</p>
    </div>}
    {room.stage==='clues'&&<div className="clue-twist">
      <div><Sparkles/><span>Optional twist</span><strong>{style}</strong></div>
      <p>{hint}</p>
    </div>}
    {canMark&&<p className="clue-hunch" role="status">{hunch?
      <>Private hunch · <strong>{hunch.name}</strong> · Tap again to clear</>:
      'Tap a name to save a private hunch. Vote later.'}</p>}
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
  </div>
}
