import {useEffect,useEffectEvent,useState} from 'react'

type TiltStatus='idle'|'waiting'|'unavailable'|'ready'|'center'
type OrientationAPI=typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<PermissionState>}

// Keep this hook mounted from the Ready tap through the end of the turn.
export function useFlipTilt(active:boolean,onMove:(correct:boolean)=>void){
  const [listening,listen]=useState(false)
  const [status,setStatus]=useState<TiltStatus>('idle')
  const score=useEffectEvent((correct:boolean)=>{if(active)onMove(correct)})

  // iOS requires the permission request to originate in a user gesture.
  async function enable(){
    if(listening||status==='waiting')return
    const sensor=window.DeviceOrientationEvent as OrientationAPI|undefined
    if(!sensor){setStatus('unavailable');return}
    setStatus('waiting')
    try {
      if(sensor.requestPermission&&await sensor.requestPermission()!=='granted'){
        setStatus('unavailable')
        return
      }
      listen(true)
    } catch {setStatus('unavailable')}
  }

  useEffect(()=>{
    if(!listening)return
    // Some browsers expose the API but send only null readings.
    const timeout=window.setTimeout(()=>{
      setStatus('unavailable')
      listen(false)
    },1800)
    let armed=false
    let lastMove=-Infinity
    let first=true
    function reset(){
      armed=false
      if(!first)setStatus('center')
    }
    function read({beta,gamma}:DeviceOrientationEvent){
      if(document.hidden||beta===null||gamma===null||!Number.isFinite(beta)||!Number.isFinite(gamma))return
      if(first){
        first=false
        window.clearTimeout(timeout)
        setStatus('center')
      }
      // Vertical component of the screen normal, independent of which edge
      // is up. Require a return within 17° of upright before another 34° tip.
      const z=Math.cos(beta*Math.PI/180)*Math.cos(gamma*Math.PI/180)
      if(!armed&&Math.abs(z)<0.30){
        armed=true
        setStatus('ready')
      }else if(armed&&Math.abs(z)>0.56){
        reset()
        const now=performance.now()
        if(now-lastMove<550)return
        lastMove=now
        score(z<0)
      }
    }
    window.addEventListener('deviceorientation',read)
    document.addEventListener('visibilitychange',reset)
    return ()=>{
      window.clearTimeout(timeout)
      window.removeEventListener('deviceorientation',read)
      document.removeEventListener('visibilitychange',reset)
    }
  },[listening])

  return {enable,status}
}
