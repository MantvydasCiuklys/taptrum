import * as sound from '../sound'
import {makePad,sampleRate,type Pad} from './boothAudio'

// One-based indices travel with the shuffled lines. Zero means no cue.
// Keep even the longest effect inside the pause before the line is read.
const effects=['Bell','Boing','Pop','Bleep','Womp'] as const
const stage=['Zap','Rattle','Tick','Buzz','Crash'] as const satisfies readonly Pad[]
const reef=['Splash','Wind','Clunk','Chirp','Laser'] as const satisfies readonly Pad[]

const foley=(set:string)=>set==='stage'?stage:set==='reef'?reef:undefined
export const soundBank=(set:string)=>foley(set)??effects

export function playEffect(id:number,set:string){
  const pad=foley(set)?.[id-1]
  const ctx=sound.getContext()
  if(!effects[id-1]||!ctx||ctx.state==='closed'||!sound.enabled||document.hidden)return
  const bus=ctx.createGain()
  bus.connect(ctx.destination)
  const start=ctx.currentTime+.035
  const tone=(wave:OscillatorType,offset:number,duration:number,peak:number,hz:number[])=>{
    const osc=ctx.createOscillator()
    const envelope=ctx.createGain()
    const at=start+offset
    osc.type=wave
    osc.frequency.setValueAtTime(hz[0],at)
    for(let i=1;i<hz.length;i++){
      osc.frequency.exponentialRampToValueAtTime(hz[i],at+duration*i/(hz.length-1))
    }
    envelope.gain.setValueAtTime(0,at)
    envelope.gain.linearRampToValueAtTime(peak,at+.006)
    envelope.gain.linearRampToValueAtTime(peak*.68,at+duration*.48)
    envelope.gain.exponentialRampToValueAtTime(.0001,at+duration)
    osc.connect(envelope).connect(bus)
    osc.start(at)
    osc.stop(at+duration)
  }
  if(pad){
    const frames=makePad(pad)
    const src=ctx.createBufferSource()
    src.buffer=ctx.createBuffer(1,frames.length,sampleRate)
    src.buffer.getChannelData(0).set(frames)
    bus.gain.value=.16
    src.connect(bus)
    src.start(start)
  }else switch(id){
    case 1:
      // Inharmonic overtones give a struck brass bell its bright attack.
      tone('sine',0,.6,.11,[988])
      tone('sine',0,.32,.045,[2581])
      tone('sine',0,.16,.025,[3705])
      break
    case 2:
      tone('triangle',0,.6,.19,[160,1050,250,760,310,580,344,490,370,431,390])
      break
    case 3:
      tone('sine',0,.13,.2,[270,370,1300])
      tone('sine',.09,.16,.17,[335,580,1500])
      tone('sine',.22,.19,.15,[420,760,1750])
      break
    case 4:
      tone('square',0,.09,.046,[625])
      tone('square',.12,.1,.041,[936])
      tone('square',.25,.17,.041,[749,748,380])
      break
    case 5:
      for(const [partial,level] of [[1,.13],[2,.058],[3,.042],[4,.027]]){
        tone('sine',0,.23,level,[294,275,250].map(hz=>hz*partial))
        tone('sine',.22,.39,level,[245,219,192,146,109].map(hz=>hz*partial))
      }
      break
  }
  // Also expire queued sounds when the device won't unlock the context.
  const stop=()=>{
    clearTimeout(end)
    document.removeEventListener('visibilitychange',stop)
    bus.disconnect()
  }
  const end=window.setTimeout(stop,950)
  document.addEventListener('visibilitychange',stop)
  return stop
}
