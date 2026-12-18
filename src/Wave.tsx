import {useEffect,useState} from 'react'
import {Hand} from 'lucide-react'
import type {Room} from './protocol'
import './wave.css'

// Use server time so a phone with an inaccurate clock can still react.
// One timer per lobby clears the highlights without another network event.
export function useWaves(room:Room){
  const [expired,expire]=useState(0)
  const now=Math.max(room.serverNow,expired)
  const active=room.players.filter(p=>p.waveUntil&&p.waveUntil>now)
  const next=Math.min(...active.map(p=>p.waveUntil!))
  useEffect(()=>{
    if(!Number.isFinite(next))return
    const timer=window.setTimeout(()=>expire(next),next-now)
    return ()=>window.clearTimeout(timer)
  },[next,now])
  return active
}

export function WaveBadge({name}:{name:string}){
  return <span className="wave-badge" role="status" aria-label={name+' waved'}><Hand/></span>
}
