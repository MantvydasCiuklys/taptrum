import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Check, EyeOff, Gavel, OctagonX, Flame, MessagesSquare, Pencil, SkipForward, Sparkles, X} from 'lucide-react'
import {Modal,ModalTitle} from '../Dialog'
import {TeamMark} from '../TeamMark'
import type {PerformanceMark} from '../protocol'
import {Face, type Props} from '../players'
import {Prompt} from './controls'
import {useDisplayPages} from './useDisplayPages'
import {play} from '../sound'
import {dealTwists} from './performTwists'
import TurnBoard from './TurnBoard'
import './perform.css'

function Recap({room,edit}:{room:Props['room'];edit?:(index:number)=>void}){
  const cards=room.performance??[]
  const size=room.tvDistance?4:6
  const {visible,index,pages}=useDisplayPages(room,cards,size,4100)
  const start=index*size
  let run=0,best=0,end=0
  for(const [index,card] of cards.entries()){
    run=card.solved?run+1:0
    if(run>best){
      best=run
      end=index+1
    }
  }
  return <>
    {(best>1||pages>1)&&<div className="act-streak">
      {best>1&&<><Flame/>Best streak · {best} in a row</>}
      {pages>1&&<span>Page {index+1} / {pages}</span>}
    </div>}
    {edit&&cards.some(c=>!c.foul)&&<p className="act-help">Tap a card to correct the score.</p>}
    <div className="act-log" data-columns={room.display?Math.min(size/2,visible.length):undefined}>
      {visible.map((card,i)=>{
        const id=start+i
        const streak=best>1&&id>=end-best&&id<end?'in-streak':''
        const content=<>
          {card.solved?<Check aria-label="Solved"/>:card.foul?<OctagonX className="act-foul" aria-label="Buzzed"/>:<X aria-label="Passed"/>}
          <span className="act-word">{card.word}</span>
          {card.foul&&<span className="guessed-by">Slipped up</span>}
          {card.guesser&&<span className="guessed-by">{room.players.find(p=>p.id===card.guesser)?.name}</span>}
        </>
        return edit&&!card.foul?
          <button key={id} className={streak} onClick={()=>edit(id)}>{content}<Pencil aria-hidden="true"/></button>:
          <div key={id} className={streak}>{content}</div>
      })}
    </div>
  </>
}

function CorrectCard({room,busy,action,card,index,close}:Props&{card:PerformanceMark;index:number;close:()=>void}){
  const guessers=room.players.filter(p=>p.id!==room.performer&&p.id!==card.referee&&!p.left)
  function choose(guesser:string|null){
    if(guesser===(card.guesser??null))return close()
    action({type:'performFix',round:room.round,index,revision:card.revision??0,guesser},()=>{play('tap');close()})
  }
  return <Modal className="act-fix" close={close}>
    <ModalTitle>Who got it?</ModalTitle>
    <p>{card.word}</p>
    <div role="group" aria-label="Correct the score">
      {guessers.map(p=><button className="secondary" key={p.id} disabled={busy}
        aria-pressed={card.guesser===p.id} onClick={()=>choose(p.id)}>
        {card.guesser===p.id&&<Check/>}{p.name}{p.team!==undefined&&<TeamMark team={p.team} silent/>}
      </button>)}
      <button className="secondary" aria-pressed={!card.solved} disabled={busy} onClick={()=>choose(null)}>
        <SkipForward/>Passed
      </button>
    </div>
    {room.phase==='play'&&!room.practice&&<small>The clock keeps running.</small>}
  </Modal>
}

function PrivateCard({room,edit}:{room:Props['room'];edit?:()=>void}){
  const {word,avoid,turnIndex:index=1}=room
  const talk=room.game==='describe'
  const card=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    // A long roster can require a swipe. Bring each new word back into
    // view after scoring without moving a player who's already reading it.
    const prompt=card.current
    if(prompt&&index>1&&prompt.getBoundingClientRect().top<0){
      prompt.closest('.match')?.scrollIntoView({block:'start',behavior:'instant'})
    }
  },[index])
  const [twists]=useState(()=>dealTwists(talk,room.practice,room.gameInstance+'.'+room.round))
  const [enabled,toggle]=useState(twists.enabled)
  const cue=twists.order[(index-1)%twists.order.length]
  useEffect(()=>twists.save(enabled,cue),[twists,enabled,cue])
  return <>
    <div className="secret-action">
      {edit?<button className="act-last" aria-label="Correct last card" onClick={edit}><Pencil/>Fix last</button>:
        <span><EyeOff/><span className="act-private">Keep this hidden</span>
          <span className="act-instruction">{talk?'Give clues':'Act silently'}</span></span>}
      <button type="button" className="act-toggle" role="switch" aria-checked={enabled}
        title="Try a new style on each card" onClick={()=>toggle(!enabled)}>
        <Sparkles/>Twists<i/>
      </button>
    </div>
    <div key={index} className="act-card" ref={card} aria-live="polite">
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
    <div className="secret-action"><span><Gavel/>You’re the referee</span><span><EyeOff/>Keep hidden</span></div>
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
  const [editing,edit]=useState<number>()
  const actor=room.players.find(p=>p.id===room.performer)
  const mine=room.me===room.performer
  const talk=room.game==='describe'
  const reveal=room.phase==='reveal'
  const lastIndex=(room.turnIndex??1)-2
  // The referee may skip a card while the score picker is open.
  useEffect(()=>{
    if(!reveal&&editing!==undefined&&editing!==lastIndex)edit(undefined)
  },[editing,lastIndex,reveal])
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
  const refereeAway=referee&&(referee.left||!referee.connected)
  const refereeNote=referee&&<p className="act-referee"><Gavel/>{referee.left?'No referee for this card':
    !referee.connected?'Referee reconnecting · Keep guessing':referee.name+' is listening for banned words'}</p>
  const guessers=room.players.filter(p=>p!==actor&&p!==referee&&!p.left)
  const submit=(solved:boolean,guesser?:string)=>{
    if(!busy && room.turnIndex!==undefined)action({type:'perform',round:room.round,turnIndex:room.turnIndex,solved,guesser},
      ()=>play(solved?'correct':'tap'))
  }
  const last=room.lastMark??room.performance?.at(-1)
  const changing=editing===undefined?undefined:reveal?room.performance?.[editing]:editing===lastIndex?last:undefined
  const correction=mine&&editing!==undefined&&changing&&!changing.foul&&<CorrectCard room={room}
    busy={busy} action={action} index={editing} card={changing} close={()=>edit(undefined)}/>

  if(reveal)return <>
    <Prompt title={name+' got '+room.solved+' right'} caption={room.performanceFinished?'All cards played':'Time’s up'}/>
    {score}
    {room.performance?.length?<Recap room={room} edit={mine?edit:undefined}/>:<p className="phone-help">No prompts completed.</p>}
    {correction}
  </>

  if(!mine&&referee?.id===room.me)return <><Referee room={room} busy={busy} action={action} name={actor.name}/>{score}</>
  if(!mine)return <>
    <div className="performer"><Face player={actor}/></div>
    <Prompt title={heading} caption={'Card '+room.turnIndex+' · '+(talk?'Guess the secret word':'Guess the action')}/>
    <div className="out-loud"><MessagesSquare/>{description}</div>
    {refereeNote}
    {room.me==='host'&&!room.practice?<TurnBoard room={room} scored="solved"/>:score}
  </>
  return <>
    <PrivateCard room={room} edit={last&&!last.foul?()=>edit(lastIndex):undefined}/>
    <div className={guessers.length>6?'who-got-it crowd':'who-got-it'} role="group" aria-label="Who got it?">
      <strong><Check/>Who got it?</strong>
      <div>{guessers.map(p=><button className="secondary" key={p.id} disabled={busy}
        aria-label={p.name+' got it'} onClick={()=>submit(true,p.id)}><Face player={p} small/></button>)}</div>
      <button className="secondary pass-card" disabled={busy} onClick={()=>submit(false)}><SkipForward/>Pass</button>
    </div>
    {score}
    {refereeAway&&refereeNote}
    {correction}
  </>
}
