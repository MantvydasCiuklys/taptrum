import {useEffect,useState} from 'react'
import type {Room} from '../protocol'

// Keep a stable page while acknowledgements arrive. Changes of game,
// question or ballot always begin at page one on the paired display.
export function useDisplayPages<T>(room:Room,items:T[],size:number,interval=4800){
  const [offset,setOffset]=useState(0)
  const pages=room.display?Math.max(1,Math.ceil(items.length/size)):1
  // Short auto-advance windows still need time for every seat on screen.
  const rotating=(room.phase==='reveal'||room.phase==='final')&&room.flow&&!room.flow.held
  const period=rotating&&room.autoSeconds?Math.min(interval,room.autoSeconds*1000/pages):interval
  const index=offset<pages?offset:0
  useEffect(()=>{
    setOffset(0)
    if(pages<2)return
    const timer=window.setInterval(()=>setOffset(n=>(n+1)%pages),period)
    return ()=>window.clearInterval(timer)
  },[room.gameInstance,room.round,room.stage,room.phase,pages,period])
  return {visible:pages>1?items.slice(index*size,(index+1)*size):items,index,pages}
}
