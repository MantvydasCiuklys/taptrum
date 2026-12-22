import {useEffect,useRef} from 'react'
import type {Room} from '../protocol'
import {remaining} from './round'

// Unfinished work should still count when someone is focused on drawing or
// writing. Send it just before time runs out, leaving slower networks a
// moment to transfer it before the server moves on.
export function useLastCall(room:Room,done:boolean,send:()=>void){
  const latest=useRef(send)
  latest.current=send
  useEffect(()=>{
    if(done||room.pausedMs||room.practice)return
    const handle=window.setTimeout(()=>latest.current(),Math.max(0,remaining(room)-1400))
    return ()=>window.clearTimeout(handle)
  },[room.endAt,done])
}
