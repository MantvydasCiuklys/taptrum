import {useEffect,useRef} from 'react'
import type {Room} from '../protocol'
import {games} from '../games'
import {remaining} from './round'

// Unfinished work should still count when someone is focused on drawing,
// writing or choosing. Send it just before time runs out, leaving slower
// networks a moment to transfer it before the server moves on.
// Once three of four places are taken, the last one is no longer a choice.
export const fillLast=(order:string)=>order.length===3?order+[...'0123'].find(n=>!order.includes(n)):order

export function useLastCall(room:Room,done:boolean,send:()=>void){
  const latest=useRef(send)
  latest.current=send
  const paused=!!room.pausedMs
  const idle=done||paused||!!room.practice||room.me==='host'||room.phase!=='play'||!games[room.game].seconds
  useEffect(()=>{
    if(idle)return
    const handle=window.setTimeout(()=>latest.current(),Math.max(0,remaining(room)-1400))
    return ()=>window.clearTimeout(handle)
  },[room.endAt,idle])
}
