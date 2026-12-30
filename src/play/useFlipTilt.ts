import {useEffect,useEffectEvent,useRef,useState} from 'react'

type TiltStatus='idle'|'waiting'|'unavailable'|'ready'|'center'|'reset'
type OrientationAPI=typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<PermissionState>}

// Calibrate during the countdown. Scoring only starts with the live card.
export function useFlipTilt(reading:boolean,active:boolean,onMove:(correct:boolean)=>void){
  const [listening,listen]=useState(false)
  const [status,setStatus]=useState<TiltStatus>('idle')
  const tap=useRef<()=>void>(()=>{})
  const enabled=useEffectEvent(()=>active&&!document.hidden)
  const score=useEffectEvent((correct:boolean)=>{
    if(!active||document.hidden)return false
    onMove(correct)
    return true
  })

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
    if(!listening||!reading)return
    // Some browsers expose the API but send only null readings.
    setStatus('waiting')
    const timeout=window.setTimeout(()=>{
      setStatus('unavailable')
      listen(false)
    },1800)
    let armed=false
    let neutral:number|undefined
    let still:number|undefined
    let direction=0
    let timer=0
    let first=true
    let lastMove=-Infinity
    function cancel(){
      window.clearTimeout(timer)
      direction=0
      still=undefined
    }
    function center(angle:number){
      // A phone against a forehead may naturally point slightly down.
      // Learn that resting angle, but never calibrate flat on a table.
      if(Math.abs(angle-(neutral??0))>(neutral===undefined?26:17)||Math.abs(angle)>30){
        cancel()
        return
      }
      if(still!==undefined&&Math.abs(angle-still)<6)return
      cancel()
      still=angle
      timer=window.setTimeout(()=>{
        if(document.hidden)return
        neutral=Math.max(-18,Math.min(18,angle))
        armed=true
        still=undefined
        setStatus('ready')
      },75)
    }
    function read({beta,gamma}:DeviceOrientationEvent){
      if(document.hidden||beta===null||gamma===null||!Number.isFinite(beta)||!Number.isFinite(gamma))return
      if(first){
        first=false
        window.clearTimeout(timeout)
        setStatus('center')
      }
      // The screen normal works in either landscape orientation and in
      // portrait. Positive means the screen faces down.
      const z=Math.cos(beta*Math.PI/180)*Math.cos(gamma*Math.PI/180)
      const angle=-Math.asin(z)*180/Math.PI
      if(!armed)return center(angle)
      const delta=angle-(neutral??0)
      if(Math.abs(delta)<32||Math.abs(angle)<17)return cancel()
      if(!enabled()){
        cancel()
        armed=false
        setStatus('center')
        return
      }
      if(direction===Math.sign(delta))return
      cancel()
      direction=Math.sign(delta)
      // Ignore a single jolt or a bounce past vertical. A deliberate tip
      // need only last a few sensor samples, even on a low-rate device.
      timer=window.setTimeout(()=>{
        if(!score(delta>0))return cancel()
        lastMove=performance.now()
        cancel()
        armed=false
        setStatus('reset')
      },Math.max(55,320-(performance.now()-lastMove)))
    }
    // A friend can tap as the guesser tips the handset. Cancel any
    // pending motion so it cannot also score the following card.
    tap.current=()=>{
      if(!direction)return
      cancel()
      armed=false
      setStatus('reset')
    }
    window.addEventListener('deviceorientation',read)
    return ()=>{
      tap.current=()=>{}
      cancel()
      window.clearTimeout(timeout)
      window.removeEventListener('deviceorientation',read)
    }
  },[listening,reading])

  return {enable,status,tap:()=>tap.current()}
}
