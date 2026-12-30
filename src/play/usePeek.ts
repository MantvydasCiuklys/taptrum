import {useEffect,useEffectEvent,useLayoutEffect,useState} from 'react'

// Keep a new card, open dialog or interrupted turn from appearing on the
// lock screen or reappearing automatically when a player returns.
export function useConceal(active:boolean,pausedMs:number|undefined,onHide:()=>void){
  const conceal=useEffectEvent(onHide)
  useLayoutEffect(()=>{
    if(!active)return
    const hide=()=>conceal()
    if(pausedMs||document.hidden)hide()
    document.addEventListener('visibilitychange',hide)
    document.addEventListener('freeze',hide)
    window.addEventListener('pagehide',hide)
    window.addEventListener('blur',hide)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      document.removeEventListener('freeze',hide)
      window.removeEventListener('pagehide',hide)
      window.removeEventListener('blur',hide)
    }
  },[active,pausedMs])
}

// A peek is local. Hide secrets if the player changes apps or the host
// takes a break, even before the usual auto-hide deadline.
export function usePeek(pausedMs?:number,delay=10000){
  const [visible,show]=useState(false)
  useConceal(visible,pausedMs,()=>show(false))
  useEffect(()=>{
    if(!visible)return
    const handle=window.setTimeout(()=>show(false),delay)
    return ()=>window.clearTimeout(handle)
  },[visible,delay])
  return [visible,show] as const
}
