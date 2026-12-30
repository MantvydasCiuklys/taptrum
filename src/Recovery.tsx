import {Component,useEffect,useState,type ReactNode} from 'react'
import {RefreshCw} from 'lucide-react'

// A background warm-up can fail while a perfectly playable round is still
// running. Remember the error and recover only when its view is requested.
const failedImports=new WeakSet<object>()
window.addEventListener('vite:preloadError',event=>{
  const error=(event as Event&{payload?:unknown}).payload
  if(error&&typeof error==='object')failedImports.add(error)
})

function canRetry(){
  try{return Date.now()-Number(sessionStorage.getItem('taptrum-reloaded')??0)>60000}
  catch{return false}
}

function Reconnect({label,automatic}:{label:string;automatic:boolean}){
  const [attempt,setAttempt]=useState(automatic&&canRetry()?1:0)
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
    <p role="status">{checking?'Reconnecting…':unreachable?'Can’t reach Taptrum. Check your connection.':'Couldn’t open '+label+'.'}</p>
    <button className="secondary" disabled={checking} onClick={()=>setAttempt(n=>n+1)}>
      <RefreshCw/>Try again
    </button>
  </main>
}

// Keep the header (especially Join and Leave) available if a nested screen
// cannot open. A new game or a trip back to the lobby resets this boundary.
export class Recovery extends Component<{label:string;children:ReactNode}> {
  state={failed:false,automatic:false}
  static getDerivedStateFromError(error:unknown){
    return {failed:true,automatic:!!error&&typeof error==='object'&&failedImports.has(error)}
  }

  render(){
    return this.state.failed?<Reconnect label={this.props.label} automatic={this.state.automatic}/>:this.props.children
  }
}
