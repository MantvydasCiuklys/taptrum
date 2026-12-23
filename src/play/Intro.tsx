import {useEffect,useMemo,useState,useSyncExternalStore} from 'react'
import {Check,Disc3,Headphones,Pause,Play,RotateCcw,Volume2} from 'lucide-react'
import {clipAt,clipPoints,clipWindows,introClips,introLeadIn} from '../../shared/intro.mjs'
import {introKeys} from '../music/introKeys'
import {localClip,playClip,type Clip} from '../music/localClips'
import * as sound from '../sound'
import {Voters,type Props} from '../players'
import './intro.css'

function Playback({clip,seconds,waiting,auto}:{clip:Clip;seconds:number;waiting:boolean;auto:boolean}){
  const enabled=useSyncExternalStore(sound.onChange,sound.isEnabled)
  const [attempt,play]=useState(0)
  const [playing,setPlaying]=useState(false)
  const [blocked,lock]=useState(false)
  const [stopped,stop]=useState(false)

  useEffect(()=>{
    if(waiting||!enabled||stopped||(!auto&&!attempt))return
    const ctx=sound.getContext()
    if(!ctx||document.hidden){
      lock(true)
      return
    }
    if(ctx.state!=='running'){
      // On WebKit even a user-initiated resume can complete asynchronously.
      // Wait for that transition without requiring a second tap.
      lock(true)
      const resume=()=>{if(ctx.state==='running')play(n=>n+1)}
      ctx.addEventListener('statechange',resume)
      return ()=>ctx.removeEventListener('statechange',resume)
    }
    const quieten=sound.playAloud()
    const source=playClip(ctx,clip,seconds)
    source.onended=()=>{setPlaying(false);quieten();source.disconnect()}
    setPlaying(true)
    lock(false)
    const hide=()=>{if(document.hidden)stop(true)}
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      source.onended=null
      source.stop()
      source.disconnect()
      quieten()
      setPlaying(false)
    }
  },[waiting,auto,attempt,enabled,clip,seconds,stopped])

  function press(){
    if(playing)return stop(true)
    if(!sound.enabled)sound.toggle()
    sound.unlock()
    if(waiting)return
    stop(false)
    play(n=>n+1)
  }

  return <button className="intro-play" onClick={press} disabled={waiting&&enabled}>
    {!enabled?<><Volume2/>Enable sound</>:waiting?<><Headphones/>{seconds}s clip</>:
      playing?<><Pause/>Stop audio</>:
      blocked||!auto&&!attempt?<><Play/>Play {seconds}s clip</>:<><RotateCcw/>Replay {seconds}s</>}
  </button>
}

// The bar fills by itself between renders.
function Filling({elapsed,length}:{elapsed:number;length:number}){
  const [start]=useState(elapsed)
  const done=Math.min(100,Math.max(0,100*elapsed/length))
  return <b className="filling" style={{transform:'translateX('+(done-100)+'%)',animationDuration:length+'ms',animationDelay:-start+'ms'}}/>
}

export default function Intro({room,action,busy}:Props){
  const reveal=room.phase==='reveal'
  const host=room.me==='host'
  const speaker=room.practice?!host:!room.display&&(host||room.hosting)
  const {audio,local,start=room.serverNow+introLeadIn,credit,bid}=room.intro!
  const {pulse,lead,bass}=audio??{}
  const clip=useMemo(()=>local?localClip(room.code,local):
    pulse&&lead&&bass?introKeys({pulse,lead,bass}):undefined,[room.code,local,pulse,lead,bass])
  const missing=speaker&&local&&!clip
  // Anchor to the first snapshot. Incoming votes must not restart a clip.
  const [epoch]=useState(()=>Date.now()+start-room.serverNow)
  const [elapsed,tick]=useState(()=>Date.now()-epoch)
  const waiting=!reveal&&elapsed<0
  const level=clipAt(elapsed,room.pace)
  const next=clipWindows(room.pace)[level+1]
  useEffect(()=>{
    if(reveal||level===2)return
    // Wake up only when the caption changes: at the start, then every second.
    const wait=elapsed<0?-elapsed:(next-elapsed)%1000||1000
    const timer=window.setTimeout(()=>tick(Date.now()-epoch),wait+10)
    return ()=>window.clearTimeout(timer)
  },[epoch,elapsed,level,next,reveal])
  const picked=room.answer!==undefined
  const right=picked&&room.answer===room.correct
  const points=(i:number)=>clipPoints(i,room.accuracyOnly)
  const answers=Object.values(room.answers??{})
  const found=answers.filter(v=>v===room.correct).length
  const seconds=reveal?7:introClips[level]
  return <section className="intro-board">
    <div className="intro-stage">
      <div className="intro-genre"><Disc3/>{room.category}</div>
      <h1>{reveal?room.choices![room.correct!]:room.prompt}</h1>
      {reveal?<p className="intro-credit">{credit}</p>:
        <div className="intro-bars" role="group" aria-label="Listening windows">
          {introClips.map((clip,i)=><div key={clip} className={level===i?'live':level>i?'past':''}>
            <strong>{clip}s</strong>
            <span>{points(i).toLocaleString()} pts</span>
            <i>{i<level||i===2&&level===2?<b/>:i===level&&<Filling elapsed={elapsed-clipWindows(room.pace)[i]} length={next-clipWindows(room.pace)[i]}/>}</i>
          </div>)}
        </div>}
      <div className="intro-controls">
        {missing?<p role="alert">Audio is missing. {room.hosting?'Open Host and choose Back to lobby':'Choose Back to lobby'} to reselect files or use built-in tunes.</p>:
          speaker&&clip?<Playback key={room.phase+level} clip={clip} seconds={seconds} waiting={waiting} auto={!reveal}/>:
          !reveal&&<span><Headphones/>Listen to the host</span>}
        {!missing&&!reveal&&<span>{waiting?'Get ready':level<2?'Next clip in '+Math.ceil((next-elapsed)/1000)+'s':'Last clip'}</span>}
      </div>
    </div>
    <div className="intro-picks">
      {room.choices!.map((title,i)=>{
        const mine=i===room.answer
        const winner=reveal&&i===room.correct
        const votes=answers.filter(v=>v===i).length
        return <button key={title} className={winner?'correct':mine?'mine':''} aria-pressed={host?undefined:mine}
          disabled={host||waiting||picked||reveal||busy}
          onClick={()=>action({type:'answer',value:i,round:room.round})}>
          <b>{winner?<Check aria-label="Correct"/>:'ABCD'[i]}</b><span>{title}</span>
          {mine&&!reveal&&<Check aria-label="Your pick"/>}
          {reveal&&<small>{votes} {votes===1?'vote':'votes'}</small>}
          <Voters room={room} value={i}/>
          {mine&&reveal&&<em>Your pick</em>}
        </button>
      })}
      <p role="status">{reveal?host?answers.length?found+' of '+answers.length+' guesses correct':'No guesses this time':
        !picked?'Time’s up':right?'You got it!':'Better luck on the next tune.':
        picked?'Guess locked in · '+bid?.toLocaleString()+' pts if correct':
        missing?'':host?'One guess per player':'Pick a title or wait for a longer clip.'}</p>
    </div>
  </section>
}
