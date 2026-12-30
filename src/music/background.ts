import {styles} from '../../shared/music.mjs'
import * as sound from '../sound'

type Mood='bright'|'soft'
const key='taptrum-music'
// Quiet enough to talk over, and below every sound cue.
const moods:Record<Mood,{level:number;cutoff:number}>={bright:{level:.2,cutoff:5200},soft:{level:.13,cutoff:1500}}
const repeats=6

let on=false
try{on=localStorage.getItem(key)==='on'}catch{/* Storage is optional. */}
let mood:Mood|null=null
let worker:Worker|undefined
let broken=false
let track=Math.floor(Math.random()*styles.length*12)
let band:{context:AudioContext;gain:GainNode;filter:BiquadFilterNode;source?:AudioBufferSourceNode}|undefined
const listeners=new Set<()=>void>()

export const isOn=()=>on
export function subscribe(listener:()=>void){
  listeners.add(listener)
  return ()=>{listeners.delete(listener)}
}

function stop(){
  if(!band)return
  const {context,gain,source}=band
  band=undefined
  gain.gain.setTargetAtTime(0,context.currentTime,.12)
  source?.stop(context.currentTime+.7)
}

// Render each loop away from the page, which has a round to draw.
function request(){
  worker??=new Worker(new URL('./bandWorker.ts',import.meta.url),{type:'module'})
  worker.onmessage=({data}:MessageEvent<{samples:Float32Array<ArrayBuffer>;sampleRate:number}>)=>{
    if(!band||band.source)return
    const {context,filter}=band
    const buffer=context.createBuffer(1,data.samples.length,data.sampleRate)
    buffer.copyToChannel(data.samples,0)
    const source=band.source=context.createBufferSource()
    const fade=context.createGain()
    const start=context.currentTime+.05,end=start+buffer.duration*repeats
    fade.gain.setValueAtTime(0,start)
    fade.gain.linearRampToValueAtTime(1,start+.6)
    fade.gain.setValueAtTime(1,end-1.2)
    fade.gain.linearRampToValueAtTime(0,end)
    source.buffer=buffer
    source.loop=true
    source.connect(fade).connect(filter)
    source.start(start)
    source.stop(end)
    const current=band
    source.onended=()=>{
      fade.disconnect()
      if(band!==current)return
      current.source=undefined
      request()
    }
  }
  worker.onerror=()=>{broken=true;stop()}
  // Step through the styles so that neighbors never share a key or a tempo.
  track=(track+17)%(styles.length*12)
  worker.postMessage(track)
}

function update(){
  const context=sound.getContext()
  if(!on||broken||!mood||!sound.enabled||document.hidden||context?.state!=='running')return stop()
  if(band?.context!==context){
    stop()
    const gain=context.createGain(),filter=context.createBiquadFilter()
    gain.gain.value=0
    filter.type='lowpass'
    filter.connect(gain).connect(context.destination)
    band={context,gain,filter}
    request()
  }
  const {level,cutoff}=moods[mood]
  band!.gain.gain.setTargetAtTime(level,context.currentTime,.5)
  band!.filter.frequency.setTargetAtTime(cutoff,context.currentTime,.5)
}

export function setMood(next:Mood|null){
  mood=next
  update()
}
export function turn(next:boolean){
  if(on===next)return
  on=next
  try{localStorage.setItem(key,on?'on':'off')}catch{/* This visit only. */}
  // Asking for music also means asking for sound.
  if(on&&!sound.enabled)sound.toggle()
  listeners.forEach(listener=>listener())
  sound.unlock()
  update()
}

sound.onChange(update)
sound.onRunning(update)
document.addEventListener('visibilitychange',update)
