import {Check, Clock3, SkipForward} from 'lucide-react'
import {useLayoutEffect,useState} from 'react'
import type {Room} from '../protocol'
import {duration,remaining} from './round'
import './turnboard.css'

export function useSeconds(room:Room){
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

// Mount alongside the round, not inside the dialog. A player may have
// taken time to open it since the server last sent an update.
export function useDialogClock(room:Room){
  const seconds=useSeconds(room)
  const label=seconds<60?seconds+'s':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
  return <span className={'dialog-clock'+(seconds<=10?' hurry':'')} role="timer"><Clock3/>{label}</span>
}

// While someone performs, the room looks up for two things: how long is left
// and how many they have. Both are big enough to read from a sofa.
export default function TurnBoard({room,scored}:{room:Room;scored:string}){
  const seconds=useSeconds(room)
  return <div className="turn-board">
    <div className={seconds<=10?'turn-clock hurry':'turn-clock'} aria-hidden="true">
      <strong key={seconds<=5?seconds:'time'}>{seconds<60?seconds:Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')}</strong>
      <span><Clock3/>{seconds<60?seconds===1?'second left':'seconds left':'left'}</span>
    </div>
    <div className="turn-hits"><strong key={room.solved}>{room.solved}</strong><span><Check/>{scored}</span></div>
    <div><strong key={room.passed}>{room.passed}</strong><span><SkipForward/>passed</span></div>
  </div>
}
