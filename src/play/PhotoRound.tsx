import {useEffect,useState} from 'react'
import type {Socket} from 'socket.io-client'
import type {Props} from '../players'
import Photo from './Photo'

export default function PhotoRound(props:Props & {socket?:Socket}){
  const {room,socket}=props
  const {gameInstance:instance,round,photo,practice}=room
  const count=practice?0:photo?.entries.length??0
  const [images,show]=useState<string[]|null>()
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    if(!socket||!count)return
    let current=true
    function request(){
      show(undefined)
      socket?.timeout(8000).emit('photo:read',{instance,round},(error:unknown,urls?:string[])=>{
        if(!current)return
        show(!error&&Array.isArray(urls)&&urls.length===count?urls:null)
      })
    }
    socket.on('connect',request)
    if(socket.connected)request()
    return ()=>{
      current=false
      socket.off('connect',request)
    }
  },[socket,instance,round,count,attempt])
  if(!photo||!count)return <Photo {...props}/>
  if(!images)return <section className="photo-round" role="status">
    {images===null?<><p>Couldn’t load the photos.</p>
      <button className="primary" onClick={()=>retry(n=>n+1)}>Try again</button></>:<p>Loading photos…</p>}
  </section>
  const entries=photo.entries.map((entry,i)=>({...entry,src:images[i]}))
  return <Photo {...props} room={{...room,photo:{...photo,entries}}}/>
}
