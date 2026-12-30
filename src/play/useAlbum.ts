import {useEffect,useState} from 'react'
import type {Socket} from 'socket.io-client'
import type {Room} from '../protocol'

// Fetch each ballot once, separately from the much smaller game state.
export function useAlbum(room:Room,socket?:Socket){
  const {gameInstance:instance,round,game,practice}=room
  const channel=game==='photo'?'photo:read':'sound:read'
  const count=practice?0:(room.photo??room.booth)?.entries.length??0
  const [media,show]=useState<string[]|null>()
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    if(!socket||!count)return
    let current=true
    function request(){
      show(undefined)
      socket?.timeout(8000).emit(channel,{instance,round},(error:unknown,clips?:string[])=>{
        if(!current)return
        show(!error&&Array.isArray(clips)&&clips.length===count?clips:null)
      })
    }
    socket.on('connect',request)
    if(socket.connected)request()
    return ()=>{
      current=false
      socket.off('connect',request)
    }
  },[socket,channel,instance,round,count,attempt])
  return {media,count,retry:()=>retry(n=>n+1)}
}
