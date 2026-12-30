import {useEffect} from 'react'
import {useBatteryMode} from './device'

// Release a screen as soon as its game goes away. Browsers automatically
// revoke a lock in the background, so reacquire it on a return to the tab.
export function useWakeLock(active:boolean){
  const battery=useBatteryMode()
  useEffect(()=>{
    if(!active||battery||!navigator.wakeLock)return
    let disposed=false
    let pending=false
    let lock:WakeLockSentinel|undefined
    const acquire=async()=>{
      if(disposed||document.hidden||pending||(lock&&!lock.released))return
      pending=true
      try {
        lock=await navigator.wakeLock.request('screen')
        if(disposed||document.hidden)await lock.release()
      } catch {
        // Low battery, plain HTTP or a permissions policy can prevent this.
      } finally {pending=false}
    }
    void acquire()
    document.addEventListener('visibilitychange',acquire)
    return ()=>{
      disposed=true
      document.removeEventListener('visibilitychange',acquire)
      void lock?.release().catch(()=>{})
    }
  },[active,battery])
}
