import {useEffect,useState} from 'react'

// A peek is local. Hide secrets if the player changes apps or the host
// takes a break, even before the usual auto-hide deadline.
export function usePeek(pausedMs?:number,delay=10000){
  const [visible,show]=useState(false)
  useEffect(()=>{
    if(!visible)return
    const hide=()=>show(false)
    if(pausedMs||document.hidden){hide();return}
    const handle=window.setTimeout(hide,delay)
    document.addEventListener('visibilitychange',hide)
    window.addEventListener('pagehide',hide)
    window.addEventListener('blur',hide)
    return ()=>{
      window.clearTimeout(handle)
      document.removeEventListener('visibilitychange',hide)
      window.removeEventListener('pagehide',hide)
      window.removeEventListener('blur',hide)
    }
  },[visible,pausedMs,delay])
  return [visible,show] as const
}
