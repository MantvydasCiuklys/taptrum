import {useCallback,useEffect,useState} from 'react'
import type {Socket} from 'socket.io-client'
import type {Room} from '../protocol'

type Cue={game:string;instance:string;round:number;phase:string;index:number}
export const takeMs=5000
type Selection={index:number;repeat:number}
const select=(index:number)=>(prev?:Selection)=>index<0?undefined:{index,repeat:(prev?.repeat??0)+1}

// Both ends expire a temporary selection even if the other device goes
// away. Only dedicated hosts can put a photo on the paired TV.
export function useScreenCue(room:Room,socket:Socket|undefined,count:number){
  const {game,gameInstance:instance,round,phase,pausedMs,display}=room
  const channel=game==='photo'?'photo:cue':'dub:cue'
  const host=room.me==='host'||(game==='dub'&&room.hosting)
  const canCast=!!(host&&!display&&!room.practice&&room.tvConnected&&!room.tvAway&&socket&&instance&&!pausedMs)
  const [selection,choose]=useState<Selection>()
  useEffect(()=>{
    if(!socket||!instance||pausedMs)return
    function receive(event:Cue){
      if(event?.game!==game||event.instance!==instance||event.round!==round||event.phase!==phase)return
      if(!Number.isInteger(event.index)||event.index<(game==='photo'?-1:0)||event.index>=count)return
      choose(select(event.index))
    }
    function reset(){choose(undefined)}
    if(display)socket.on(channel,receive)
    socket.on('disconnect',reset)
    return ()=>{socket.off(channel,receive);socket.off('disconnect',reset)}
  },[socket,display,game,channel,instance,round,phase,pausedMs,count])
  useEffect(()=>{
    if(!selection)return
    if(pausedMs||(game==='photo'&&!display&&!canCast)){choose(undefined);return}
    if(game==='dub'&&phase==='reveal')return
    const timer=window.setTimeout(()=>choose(undefined),game==='photo'?8000:takeMs)
    return ()=>window.clearTimeout(timer)
  },[selection,game,phase,pausedMs,display,canCast])
  const show=useCallback((index:number)=>{
    if(display||pausedMs||(game==='photo'&&!canCast))return
    choose(select(index))
    if(canCast&&socket?.connected)socket.volatile.emit(channel,{game,instance,round,phase,index})
  },[canCast,channel,display,game,instance,pausedMs,phase,round,socket])
  return {selection,show,canCast}
}
