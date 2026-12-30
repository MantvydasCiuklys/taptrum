import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ArrowDown,ArrowUp,Check,Clock3,Ellipsis,Flame,Hand,Pause,Play,RotateCcw,SkipForward,Smartphone,TimerReset,Trophy} from 'lucide-react'
import {teamNames} from '../../shared/teams.mjs'
import Avatar from '../Avatar'
import {Modal,ModalTitle} from '../Dialog'
import {flipAdult} from '../../shared/custom.mjs'
import {ScoreList,type Props} from '../players'
import type {Room} from '../protocol'
import {play} from '../sound'
import {duration} from './round'
import {useFlipTilt} from './useFlipTilt'
import {useDisplayPages} from './useDisplayPages'
import TurnBoard,{useSeconds} from './TurnBoard'
import './flip.css'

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

function teamOf(room:Room,id=room.performer){
  return room.flip?.teams?.findIndex(ids=>id&&ids.includes(id))??-1
}

// A team can drop to one player in the middle of a relay. The phone
// still needs someone on the other side to read out clues.
function needsHelp(room:Room){
  const team=teamOf(room)
  return team>=0&&!room.players.some(p=>p.id!==room.performer&&p.connected&&!p.left&&teamOf(room,p.id)===team)
}

function teamScores(room:Room){
  const guessing=teamOf(room)
  const main=room.flip?.stealing?1-guessing:guessing
  return room.flip!.teams!.map((ids,index)=>{
    const members=ids.map(id=>room.players.find(p=>p.id===id)!)
    const live=room.phase==='play'&&index===main?(room.solved??0):0
    return {members,score:members[0].score+live,name:teamNames[index],active:room.phase==='play'&&index===guessing}
  })
}

function Teams({room,roster=false}:{room:Room;roster?:boolean}){
  return <div className="flip-teams">{teamScores(room).map(({members,score,name,active})=>
    <section key={name} className={active?'active':''}>
      <h3>{name}<strong>{score}</strong></h3>
      {roster&&<div>{members.map(p=><span key={p.id} className={p.id===room.performer&&active?'current':''}>
        {p.name}{p.id===room.me?' (you)':p.left?' (left)':!p.connected?' (offline)':''}
      </span>)}</div>}
    </section>
  )}</div>
}

export function FlipResult({room}:{room:Room}){
  const [coral,blue]=teamScores(room)
  const tied=coral.score===blue.score
  return <>
    <Trophy className="trophy"/>
    <h1>{tied?coral.score?'It’s a tie!':'No points this time':(coral.score>blue.score?'Coral':'Blue')+' wins!'}</h1>
    <p>Flip It · Team relay</p>
    <Teams room={room} roster/>
  </>
}

function Scoreboard({room}:Props){
  const actor=room.players.find(p=>p.id===room.performer)!
  const next=room.players.find(p=>p.id===room.flip?.next)
  const {step,teams,stealing}=room.flip!
  const seconds=useSeconds(room)
  const live=step==='live'
  const team=teamOf(room)
  const mine=teamOf(room,room.me)
  const clues=needsHelp(room)?'One teammate short. Everyone can give clues.':
    mine<0?'Only '+teamNames[team]+' gives clues.':
    team===mine?'Give clues without saying the word.':'You’re on '+teamNames[mine]+'. Stay quiet this time.'
  // Scores are committed once, at reveal. Show the provisional total as
  // friends make guesses, without ever sending this device the word.
  const board={...room,players:room.players.map(p=>p===actor?{...p,score:p.score+(room.solved??0)}:p)}
  return <div className="flip-board">
    <Avatar index={actor.avatar} size={66}/>
    {teams&&<span className="flip-next" data-club={team}>{teamNames[team]} · {stealing?'One card to steal':'Team relay'}</span>}
    <h1>{room.practice?'You’re guessing':actor.name+(live?' is guessing':' is up')}</h1>
    <p>{!actor.connected?'Waiting for the guesser to reconnect. The host can skip this '+(stealing?'steal.':'turn.'):
      teams?(step==='countdown'?seconds+'… ':'')+clues:
      step==='countdown'?'Get ready to give clues in '+seconds+'…':
      live?'Look at the phone. Give clues without saying the word.':'When the phone goes up, start giving clues.'}</p>
    {live&&!stealing&&(room.me==='host'&&!room.practice?<TurnBoard room={room} scored="right"/>:<Tally room={room}/>)}
    {live&&stealing&&<strong className="steal-time" role="timer">{seconds}s</strong>}
    {next&&<span className="flip-next">{next===actor?'Then a full turn on the same phone':next.id===room.me?'You’re up next':'Up next · '+next.name}</span>}
    {teams?<Teams room={room} roster/>:!room.practice&&room.me==='host'&&<ScoreList room={board}/>}
  </div>
}

function Review({room,action,busy,mine}:Props&{mine:boolean}){
  const actor=room.players.find(p=>p.id===room.performer)!
  const next=room.players.find(p=>p.id===room.flip?.next)
  const cards=room.performance??[]
  const size=room.tvDistance?4:6
  const {visible,index:page,pages}=useDisplayPages(room,cards,size,3900)
  const {stealer,stealResult,teams}=room.flip!
  const bonus=room.players.find(p=>p.id===stealer)
  const canEditSteal=!!bonus&&!room.display&&!room.practice&&(room.sharedPhone||room.me===stealer)
  const seconds=useSeconds(room)
  const host=room.me==='host'||room.me===room.remote
  const canHold=!room.display&&(host?!room.flow:mine||canEditSteal)
  const skipped=!cards.length&&!room.flip?.lastWord&&!room.flip?.finished
  const best=room.flip?.best
  const friends=room.players.filter(p=>p!==actor&&!p.left)
  let longest=0,streak=0
  for(const card of cards){
    streak=card.solved?streak+1:0
    longest=Math.max(longest,streak)
  }
  return <section className="flip-review">
    <span className="kicker" data-club={teamOf(room)}>{teams?teamNames[teamOf(room)]+' · ':''}{room.flip?.finished?'Deck complete':'Turn complete'}</span>
    <h1>{skipped?'Turn skipped':<>{!room.sharedPhone&&(mine||room.practice)?'You':actor.name} got {room.solved} right</>}</h1>
    {!skipped&&<div className="flip-summary">
      <span>{room.passed} passed</span>
      {longest>1&&<span><Flame/>{longest} in a row</span>}
      {pages>1&&<span>Page {page+1} / {pages}</span>}
    </div>}
    {next&&<div className="flip-handoff">
      <span className="flip-next" data-club={teamOf(room,next.id)}>{next.id===room.me?'You’re up next':room.sharedPhone?'Pass to '+next.name:'Up next · '+next.name}{!!room.endAt&&!room.flow&&' in '+seconds+'s'}</span>
      {canHold&&!!room.endAt&&<button className="small secondary" disabled={busy}
        onClick={()=>action({type:'flipHold',round:room.round})}><Pause/>Hold recap</button>}
    </div>}
    {!room.practice&&!skipped&&mine&&!teams&&friends.length>1&&<fieldset className="flip-thanks">
      <legend>Who gave the best clues? They get 2 points.</legend>
      {friends.map(p=><button key={p.id} aria-pressed={p.id===best} disabled={busy}
        onClick={()=>action({type:'flipBest',round:room.round,id:p.id})}>{p.id===best&&<Check/>}{p.name}</button>)}
    </fieldset>}
    {room.flip?.lastWord&&<p>Last card · <b>{room.flip.lastWord}</b></p>}
    {bonus&&<div className="flip-bonus">
      <p>{stealResult?<>{room.me===bonus.id?'You':bonus.name} {stealResult.solved?'stole a point':'missed the steal'} for {teamNames[teamOf(room,bonus.id)]}</>:<>Steal skipped · {teamNames[teamOf(room,bonus.id)]}</>}</p>
      {stealResult&&(canEditSteal?
        <button className="small secondary" disabled={busy} aria-pressed={stealResult.solved}
          onClick={()=>action({type:'flipFix',index:0,round:room.round,steal:true,solved:!stealResult.solved})}>
          {stealResult.word}<span>{stealResult.solved?'Mark missed':'Mark correct'}</span>
        </button>:<b>{stealResult.word}</b>)}
    </div>}
    {teams&&<Teams room={room}/>}
    {best&&!mine&&<p className="flip-best"><Hand/>{room.players.find(p=>p.id===best)?.name} gave the best clues · +2</p>}
    {mine&&cards.length>0&&<p>Tap a card to correct a score.</p>}
    {cards.length>0&&<div className="flip-log" data-columns={room.display?Math.min(size/2,visible.length):undefined}>
      {visible.map(({word,solved},i)=>{
        const index=page*size+i
        const content=<>{solved?<Check aria-label="Correct"/>:<SkipForward aria-label="Passed"/>}<span>{word}</span></>
        return mine?<button key={index} aria-pressed={solved} disabled={busy}
          onClick={()=>action({type:'flipFix',index,round:room.round,solved:!solved})}>{content}</button>:
          <div className={solved?'hit':''} key={index}>{content}</div>
      })}
    </div>}
  </section>
}

function Guesser({room,busy,action}:Props){
  const {step,teams,stealing}=room.flip!
  const team=teamOf(room)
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
    <div className="flip-brief">
      {teams&&<span className="flip-next" data-club={team}>{teamNames[team]} · {stealing?'One card to steal':'Team relay'}</span>}
      <h1>{room.sharedPhone?actor.name+', you’re up':stealing?'Steal a point':'Your turn to guess'}</h1>
      <p>Phone to forehead, screen facing out. {needsHelp(room)?'Everyone can give clues.':teams?'Only '+teamNames[team]+' gives clues.':'Guess from your friends’ clues.'}</p>
      {room.topics.includes(flipAdult)&&<span className="flip-next">{flipAdult}</span>}
    </div>
    <div className="flip-start">
      <div className="flip-gestures">
        <span><ArrowUp/>Tilt up to pass</span>
        <span><ArrowDown/>Tilt down if right</span>
      </div>
      <p>Return upright after each tilt.</p>
      <button className="primary" disabled={busy||asking} onClick={()=>ready(false)}><Play fill="currentColor"/>{room.practice?'Try two cards':'Start my '+duration(room)+(stealing?'s steal':'s turn')}</button>
      <button className="text-button" disabled={busy||asking} onClick={()=>ready(true)}><Hand/>Play with taps only</button>
      {stealing&&control&&<button className="text-button" disabled={busy||asking} onClick={()=>action({type:'reveal'})}><SkipForward/>Skip steal</button>}
    </div>
    {teams&&<Teams room={room} roster/>}
  </section>
  const countdown=step==='countdown'
  const hint=manual?'Tap to score':tilt.status==='waiting'?'Checking motion…':tilt.status==='center'?'Return upright':'Tilt or tap'
  const category=room.category==='Voices & accents'?'Do the voice or sound':room.category==='Actions'?'Act it out':
    room.category==='Perfect pairs'?'Guess both':room.category==='Sayings'?'Guess the phrase':room.category
  return <section className={'flip-screen'+(room.practice?' demo':'')+(countdown?' counting':'')}>
    {countdown?<div className="flip-count">
      <span>Screen facing out</span>
      <strong role="timer" key={seconds}>{seconds||'Go'}</strong>
      <p>{manual?'Friends, tap Pass or Got it':hint}</p>
    </div>:<>
      <div className="flip-meter">
        {!room.practice&&<strong role="timer" className={seconds<=5?'urgent':''}><Clock3/>{seconds}s</strong>}
        {stealing?<span>Steal</span>:<span><Check/>{room.solved}</span>}
        {!room.practice&&<button className="icon" aria-label="Turn controls" onClick={()=>show(true)}><Ellipsis/></button>}
      </div>
      <div className="flip-card">
        <span data-club={team}>{teams?teamNames[team]+' · ':''}{category}</span>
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
      {control&&!stealing&&room.extensions<4&&<button className="secondary" disabled={busy} onClick={()=>action({type:'extend'},()=>show(false))}><TimerReset/>Add 30 seconds</button>}
      <button className="secondary" onClick={()=>{
        taps(!manual)
        if(manual)void tilt.enable()
        show(false)
      }}>{manual?<><Smartphone/>Enable tilt</>:<><Hand/>Use taps only</>}</button>
      {control&&<button className="secondary" disabled={busy} onClick={()=>action({type:'reveal'})}><SkipForward/>{stealing?'End steal':'End turn'}</button>}
      <button className="primary" onClick={()=>show(false)}><RotateCcw/>Back to turn</button>
    </Modal>}
  </section>
}

export default function Flip(props:Props){
  const {room}=props
  const mine=room.sharedPhone?!room.display:room.me===room.performer
  if(room.phase==='reveal')return <Review {...props} mine={mine}/>
  return mine?<Guesser key={room.performer} {...props}/>:<Scoreboard {...props}/>
}
