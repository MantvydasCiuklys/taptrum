import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ArrowDown,ArrowUp,Check,Clock3,Ellipsis,Flame,Hand,Pause,Play,RotateCcw,SkipForward,Smartphone,TimerReset} from 'lucide-react'
import Avatar from '../Avatar'
import {Modal,ModalTitle} from '../Dialog'
import {flipAdult} from '../../shared/custom.mjs'
import {ScoreList,type Props} from '../players'
import type {Room} from '../protocol'
import {play} from '../sound'
import {duration,remaining} from './round'
import {useFlipTilt} from './useFlipTilt'
import './flip.css'

function useSeconds(room:Room){
  const [seconds,setSeconds]=useState(0)
  useLayoutEffect(()=>{
    if(room.practice||!room.endAt)return
    // Stage has already corrected serverNow for time spent loading assets.
    const end=Date.now()+remaining(room)
    let handle:number
    function tick(){
      const left=Math.max(0,end-Date.now())
      setSeconds(Math.ceil(left/1000))
      if(left)handle=window.setTimeout(tick,left%1000||1000)
    }
    tick()
    return ()=>window.clearTimeout(handle)
  },[room])
  return room.practice?duration(room):seconds
}

// Fit the actual typeface and word into the available rectangle, including
// after rotation. Prefer intact words and never shrink the controls.
function BigWord({word}:{word:string}){
  const label=useRef<HTMLHeadingElement>(null)
  useLayoutEffect(()=>{
    const node=label.current!, box=node.parentElement!
    function fit(){
      const width=box.clientWidth,height=box.clientHeight
      if(!width||!height)return
      let min=16,max=Math.min(184,height)
      node.style.overflowWrap='normal'
      while(min<max){
        const size=Math.ceil((min+max)/2)
        node.style.fontSize=size+'px'
        if(node.scrollWidth>width||node.scrollHeight>height)max=size-1
        else min=size
      }
      node.style.fontSize=min+'px'
      // A solid run of up to 36 wide letters is valid in a custom pack.
      if(node.scrollWidth>width)node.style.overflowWrap='anywhere'
    }
    fit()
    const observer=new ResizeObserver(fit)
    observer.observe(box)
    document.fonts.addEventListener('loadingdone',fit)
    return ()=>{
      document.fonts.removeEventListener('loadingdone',fit)
      observer.disconnect()
    }
  },[word])
  return <div className="flip-word"><h1 key={word} ref={label} dir="auto">{word}</h1></div>
}

function Tally({room}:{room:Room}){
  return <div className="flip-tally">
    <strong key={room.solved}><Check/>{room.solved} right</strong>
    <span><SkipForward/>{room.passed} passed</span>
  </div>
}

function Scoreboard({room}:Props){
  const actor=room.players.find(p=>p.id===room.performer)!
  const next=room.players.find(p=>p.id===room.flip?.next)
  const step=room.flip!.step
  const seconds=useSeconds(room)
  const live=step==='live'
  // Scores are committed once, at reveal. Show the provisional total as
  // friends make guesses, without ever sending this device the word.
  const board={...room,players:room.players.map(p=>p===actor?{...p,score:p.score+(room.solved??0)}:p)}
  return <div className="flip-board">
    <Avatar index={actor.avatar} size={66}/>
    <h1>{room.practice?'You’re guessing':actor.name+(live?' is guessing':' is up')}</h1>
    <p>{!actor.connected?'Waiting for the guesser to reconnect.':
      step==='countdown'?'Get ready to give clues in '+seconds+'…':
      live?'Look at the phone. Give clues without saying the word.':'When the phone goes up, start giving clues.'}</p>
    {live&&<Tally room={room}/>}
    {next&&<span className="flip-next">Up next · {next.name}</span>}
    {!room.practice&&room.me==='host'&&<ScoreList room={board}/>}
  </div>
}

function Review({room,action,busy,mine}:Props&{mine:boolean}){
  const actor=room.players.find(p=>p.id===room.performer)!
  const next=room.players.find(p=>p.id===room.flip?.next)
  const cards=room.performance??[]
  const editable=mine&&!room.practice
  const seconds=useSeconds(room)
  const canHold=!room.display&&(mine||room.me==='host'||room.me===room.remote)
  const best=room.flip?.best
  const friends=room.players.filter(p=>p!==actor&&!p.left)
  let longest=0,streak=0
  for(const card of cards){
    streak=card.solved?streak+1:0
    longest=Math.max(longest,streak)
  }
  return <section className="flip-review">
    <span className="kicker">{room.flip?.finished?'Deck complete':'Turn complete'}</span>
    <h1>{!room.sharedPhone&&(mine||room.practice)?'You':actor.name} got {room.solved} right</h1>
    <div className="flip-summary">
      <span>{room.passed} passed</span>
      {longest>1&&<span><Flame/>{longest} in a row</span>}
    </div>
    {room.flip?.lastWord&&<p>Last card · <b>{room.flip.lastWord}</b></p>}
    {next&&<div className="flip-handoff">
      <span className="flip-next">Up next · {next.name}{!!room.endAt&&' in '+seconds+'s'}</span>
      {canHold&&!!room.endAt&&<button className="small secondary" disabled={busy}
        onClick={()=>action({type:'flipHold',round:room.round})}><Pause/>Hold recap</button>}
    </div>}
    {best&&!editable&&<p className="flip-best"><Hand/>{room.players.find(p=>p.id===best)?.name} gave the best clues · +2</p>}
    {editable&&friends.length>1&&<fieldset className="flip-thanks">
      <legend>Who gave the best clues? They get 2 points.</legend>
      {friends.map(p=><button key={p.id} aria-pressed={p.id===best} disabled={busy}
        onClick={()=>action({type:'flipBest',round:room.round,id:p.id})}>{p.id===best&&<Check/>}{p.name}</button>)}
    </fieldset>}
    {editable&&cards.length>0&&<p>Tap a card to correct a score.</p>}
    {(!room.display||cards.length<=8)&&cards.length>0&&<div className="flip-log">
      {cards.map(({word,solved},index)=>{
        const content=<>{solved?<Check aria-label="Correct"/>:<SkipForward aria-label="Passed"/>}<span>{word}</span></>
        return editable?<button key={index} aria-pressed={solved} disabled={busy}
          onClick={()=>action({type:'flipFix',index,round:room.round,solved:!solved})}>{content}</button>:
          <div className={solved?'hit':''} key={index}>{content}</div>
      })}
    </div>}
  </section>
}

function Guesser({room,busy,action}:Props){
  const {step}=room.flip!
  const seconds=useSeconds(room)
  const [options,show]=useState(false)
  const [tapping,taps]=useState(false)
  const [asking,request]=useState(false)
  const [flash,highlight]=useState('')
  const actor=room.players.find(p=>p.id===room.performer)!
  const control=room.me==='host'||room.me===room.remote
  const live=step==='live'&&!room.pausedMs&&seconds>0
  const tilt=useFlipTilt(live&&!tapping&&!options,mark)
  const manual=tapping||tilt.status==='unavailable'||tilt.status==='idle'
  useEffect(()=>{
    if(!flash)return
    const handle=window.setTimeout(()=>highlight(''),430)
    return ()=>window.clearTimeout(handle)
  },[flash])
  useEffect(()=>{
    if(!room.practice&&seconds>0&&seconds<=3&&!room.pausedMs)play('tick')
  },[room.practice,seconds,room.pausedMs])
  useEffect(()=>{
    if(step==='live'&&!room.practice)play('ready')
  },[step,room.practice])
  function mark(solved:boolean){
    if(!live||busy||options||!room.turnIndex)return
    action({type:'perform',round:room.round,turnIndex:room.turnIndex,solved},()=>{
      play(solved?'correct':'knock')
      highlight((solved?'hit':'pass')+room.turnIndex)
    })
  }
  async function ready(manualOnly:boolean){
    if(asking||busy)return
    taps(manualOnly)
    if(!manualOnly){
      request(true)
      await tilt.enable()
      request(false)
    }
    action({type:'flipReady',round:room.round})
  }
  if(step==='ready')return <section className="flip-ready">
    <Avatar index={actor.avatar} size={62}/>
    <h1>{room.sharedPhone?actor.name+', you’re up':'Your turn to guess'}</h1>
    <p>Phone to forehead, screen facing out. Guess from your friends’ clues.</p>
    {room.topics.includes(flipAdult)&&<span className="flip-next">{flipAdult}</span>}
    <div className="flip-gestures">
      <span><ArrowUp/>Tilt up to pass</span>
      <span><ArrowDown/>Tilt down if right</span>
    </div>
    <p>Return upright after each tilt.</p>
    <button className="primary" disabled={busy||asking} onClick={()=>ready(false)}><Play fill="currentColor"/>{room.practice?'Try two cards':'Start my '+duration(room)+'s turn'}</button>
    <button className="text-button" disabled={busy||asking} onClick={()=>ready(true)}><Hand/>Play with taps only</button>
  </section>
  const countdown=step==='countdown'
  const hint=manual?'Tap to score':tilt.status==='waiting'?'Checking motion…':tilt.status==='center'?'Return upright':'Tilt or tap'
  const category=room.category==='Voices & accents'?'Do the voice or sound':room.category==='Actions'?'Act it out':room.category
  return <section className={'flip-screen'+(room.practice?' demo':'')+(countdown?' counting':'')}>
    {countdown?<div className="flip-count">
      <span>Screen facing out</span>
      <strong role="timer" key={seconds}>{seconds||'Go'}</strong>
      <p>{manual?'Friends, tap Pass or Got it':hint}</p>
    </div>:<>
      <div className="flip-meter">
        {!room.practice&&<strong role="timer" className={seconds<=5?'urgent':''}><Clock3/>{seconds}s</strong>}
        <span><Check/>{room.solved}</span>
        {!room.practice&&<button className="icon" aria-label="Turn controls" onClick={()=>show(true)}><Ellipsis/></button>}
      </div>
      <div className="flip-card">
        <span>{category}</span>
        <BigWord word={room.word!}/>
        <div className="flip-motion" role="status">{flash?
          flash.startsWith('hit')?<b><Check/>Got it</b>:<b className="skip"><SkipForward/>Passed</b>:
          manual&&tilt.status==='unavailable'?'Tilt unavailable · Tap to score':hint}</div>
      </div>
      <div className="flip-mark">
        <button disabled={busy||!live} onClick={()=>mark(false)}>{manual?<SkipForward/>:<ArrowUp/>}Pass</button>
        <button disabled={busy||!live} onClick={()=>mark(true)}>{manual?<Check/>:<ArrowDown/>}Got it</button>
      </div>
    </>}
    {options&&<Modal close={()=>show(false)} className="flip-menu">
      <ModalTitle>Turn controls</ModalTitle>
      <p>{seconds}s left · The clock is running</p>
      {control&&room.canPause&&<button className="secondary" disabled={busy} onClick={()=>action({type:'pause'},()=>show(false))}><Pause/>Pause game</button>}
      {control&&room.extensions<4&&<button className="secondary" disabled={busy} onClick={()=>action({type:'extend'},()=>show(false))}><TimerReset/>Add 30 seconds</button>}
      <button className="secondary" onClick={()=>{
        taps(!manual)
        if(manual)void tilt.enable()
        show(false)
      }}>{manual?<><Smartphone/>Enable tilt</>:<><Hand/>Use taps only</>}</button>
      {control&&<button className="secondary" disabled={busy} onClick={()=>action({type:'reveal'})}><SkipForward/>End turn</button>}
      <button className="primary" onClick={()=>show(false)}><RotateCcw/>Back to turn</button>
    </Modal>}
  </section>
}

export default function Flip(props:Props){
  const {room}=props
  const mine=room.sharedPhone?!room.display:room.me===room.performer
  if(room.phase==='reveal')return <Review {...props} mine={mine}/>
  return mine?<Guesser {...props}/>:<Scoreboard {...props}/>
}
