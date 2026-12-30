import {useEffect,useState} from 'react'
import {RefreshCw} from 'lucide-react'

function canRetry(){
  try{return Date.now()-Number(sessionStorage.getItem('taptrum-reloaded')??0)>60000}
  catch{return false}
}

export function Reconnect({inRoom,returnLobby}:{inRoom:boolean;returnLobby?:()=>void}){
  const [attempt,setAttempt]=useState(canRetry()?1:0)
  const [checking,setChecking]=useState(!!attempt)
  const [unreachable,setUnreachable]=useState(false)
  useEffect(()=>{
    if(!attempt)return
    const controller=new AbortController()
    let active=true
    const timer=setTimeout(()=>controller.abort(),6000)
    setChecking(true)
    setUnreachable(false)
    // Keep the tab and its room connection alive if the network is down.
    // Reloading blind can replace everything with a browser error page.
    fetch(location.href,{method:'HEAD',cache:'no-store',signal:controller.signal})
      .then(reply=>{
        if(!active)return
        if(!reply.ok)throw new Error('Unavailable')
        try{sessionStorage.setItem('taptrum-reloaded',String(Date.now()))}catch{}
        location.reload()
      })
      .catch(()=>{if(active){setChecking(false);setUnreachable(true)}})
      .finally(()=>clearTimeout(timer))
    return ()=>{active=false;controller.abort();clearTimeout(timer)}
  },[attempt])
  useEffect(()=>{
    if(!unreachable)return
    const retry=()=>setAttempt(n=>n+1)
    window.addEventListener('online',retry)
    return ()=>window.removeEventListener('online',retry)
  },[unreachable])
  return <main className="loading">
    <p role="status">{checking?'Reconnecting…':unreachable?'Can’t reach Taptrum. Check your connection.':inRoom?'This screen didn’t load. You’re still in the room.':'Couldn’t open Taptrum.'}</p>
    <button className="secondary" disabled={checking} onClick={()=>setAttempt(n=>n+1)}>
      <RefreshCw/>Try again
    </button>
    {returnLobby&&<button className="text-button" onClick={returnLobby}>Back to lobby</button>}
  </main>
}
