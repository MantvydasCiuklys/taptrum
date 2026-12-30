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
    let latest=0
    function request(){
      const attempt=++latest
      show(undefined)
      socket?.timeout(8000).emit(channel,{instance,round},(error:unknown,clips?:string[])=>{
        // Ignore an old socket's timeout after a phone has reconnected.
        if(attempt!==latest)return
        show(!error&&Array.isArray(clips)&&clips.length===count&&clips.every(c=>typeof c==='string')?clips:null)
      })
    }
    socket.on('connect',request)
    if(socket.connected)request()
    return ()=>{
      latest++
      socket.off('connect',request)
    }
  },[socket,channel,instance,round,count,attempt])
  return {media,count,retry:()=>retry(n=>n+1)}
}
