import {useEffect,useState} from 'react'
import {CloudOff,Hourglass,SignalLow} from 'lucide-react'
import type {Socket} from 'socket.io-client'
import {resetClock,sampleClock} from './roomClock'

// Keep connection feedback away from the game's controls. Room moves are
// ordered, so a slow reply should invite patience instead of another tap.
export function DeliveryStatus({socket,busy,offline,hidden=false}:{socket:Socket;busy:boolean;offline:boolean;hidden?:boolean}){
  const [slow,setSlow]=useState(false)
  const [awaiting,waiting]=useState(false)
  const [down,lost]=useState(!navigator.onLine)
  useEffect(()=>{
    if(!busy){waiting(false);return}
    const timer=window.setTimeout(()=>waiting(true),1100)
    return ()=>window.clearTimeout(timer)
  },[busy])
  useEffect(()=>{
    let active=true
    let timer=0
    let delayed=0
    let generation=0
    const cloud=import.meta.env.VITE_TRANSPORT==='cloud'
    function record(ms:number){
      if(!active||document.hidden)return
      delayed=ms>=900?delayed+1:0
      if(ms>=1800||delayed>=2)setSlow(true)
      else if(ms<650)setSlow(false)
    }
    // Cloud already receives a reply on every poll. LAN transport only
    // needs a tiny acknowledgement after an idle period or a tab switch.
    function sample(){
      window.clearTimeout(timer)
      if(!active||document.hidden||!socket.connected||cloud)return
      const started=performance.now(),turn=++generation
      // A seat resume may still be flushing on the first connected frame.
      // A volatile emit can be discarded locally and falsely time out.
      socket.timeout(2400).emit('pulse',(error:Error|null,server?:number)=>{
        if(turn!==generation||!active||document.hidden)return
        const arrived=performance.now(),duration=arrived-started
        if(!error)sampleClock(socket,started,arrived,server)
        record(error?2400:duration)
        timer=window.setTimeout(sample,error||duration>=900?2300:9500)
      })
    }
    function reset(){
      generation++
      resetClock(socket)
      window.clearTimeout(timer)
      delayed=0
      setSlow(false)
    }
    function update(){
      reset()
      lost(!navigator.onLine)
      if(!document.hidden&&navigator.onLine)sample()
    }
    socket.on('connect',update).on('disconnect',reset).on('latency',record)
    document.addEventListener('visibilitychange',update)
    window.addEventListener('offline',update)
    window.addEventListener('online',update)
    update()
    return ()=>{
      active=false
      window.clearTimeout(timer)
      socket.off('connect',update).off('disconnect',reset).off('latency',record)
      document.removeEventListener('visibilitychange',update)
      window.removeEventListener('offline',update)
      window.removeEventListener('online',update)
    }
  },[socket])
  const state=offline||down?'offline':awaiting&&busy?'sending':slow?'slow':null
  if(hidden||!state)return null
  return <div className={'delivery-status '+state} role="status">
    {state==='offline'?<><CloudOff/>Reconnecting to the room…</>:
      state==='sending'?<><Hourglass/>Waiting for the room…</>:<><SignalLow/>Slow connection</>}
  </div>
}
