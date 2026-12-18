import {useEffect,useState} from 'react'
import {restore,store} from './preferences'

const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
// The origin selected for the QR can differ from the host's address.
// Use this only for connection guidance, never as an access check.
export function isLocalLink(origin:string){
  if(!origin)return false
  const host=new URL(origin).hostname.toLowerCase().replace(/\.$/,'')
  return /^(?:127|10|192\.168|169\.254|172\.(?:1[6-9]|2\d|3[01]))\./.test(host)||
    /^\[(?:::1\]|f[cd][\da-f]{2}:|fe[89ab][\da-f]:)/.test(host)||
    /\.(?:local|localhost|lan|home\.arpa)$/.test(host)||(!host.includes('.')&&!host.includes(':'))
}

// A link copied from the host computer must also work on a phone.
// Reuse the network the host chose for the room QR.
export function useRoomOrigin(){
  const [origin,setOrigin]=useState(local?'':location.origin)
  const [addresses,setAddresses]=useState<string[]>([])
  const [checking,setChecking]=useState(local)
  const [attempt,refresh]=useState(0)
  useEffect(()=>{
    if(!local)return
    const controller=new AbortController()
    setChecking(true)
    fetch('/join-origin',{cache:'no-store',signal:controller.signal}).then(r=>r.json()).then(data=>{
      if(controller.signal.aborted)return
      const available:string[]=data.origins??[]
      setAddresses(available)
      const last=restore('network','')
      setOrigin(available.includes(last)?last:data.origin||'')
    }).catch(()=>{}).finally(()=>{if(!controller.signal.aborted)setChecking(false)})
    return ()=>controller.abort()
  },[attempt])
  function select(url:string){
    setOrigin(url)
    store('network',url)
  }
  return {origin,lan:isLocalLink(origin),checking,addresses,select,retry:()=>refresh(n=>n+1)}
}
