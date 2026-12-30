import {useEffect,useState} from 'react'
import {midnightPhase} from './season'
import './midnight.css'

// Nobody should miss midnight because of a game. On New Year's Eve the shared
// screen counts down for the last half hour, by its own clock.
export default function Midnight({tv}:{tv?:boolean}){
  const [now,tick]=useState(()=>Date.now())
  const phase=midnightPhase(new Date(now))
  const near=phase!==null
  useEffect(()=>{
    // Once a minute is enough to notice the evening. Then follow the seconds.
    const wait=near?1000-Date.now()%1000:60_000
    const timer=window.setTimeout(()=>tick(Date.now()),wait+5)
    return ()=>window.clearTimeout(timer)
  },[now,near])
  if(!phase)return null
  if(phase.left>10)return <div className={'midnight-tab'+(tv?' across-room':'')}>
    Midnight in {Math.floor(phase.left/60)}:{String(phase.left%60).padStart(2,'0')}
  </div>
  return <div className="midnight" role="status">
    {phase.left>0?<b key={phase.left}>{phase.left}</b>:<>
      <div className="confetti" aria-hidden="true">{Array.from({length:42},(_,i)=>
        <i key={i} style={{left:(i*17.53%100)+'%',animationDelay:(i%11)*.13+'s'}}/>)}</div>
      <strong>Happy New Year!</strong><span>{phase.year}</span>
    </>}
  </div>
}
