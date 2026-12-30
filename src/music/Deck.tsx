import {useEffect,useMemo,useState,useSyncExternalStore} from 'react'
import {AudioLines, Headphones, Pause, Play, RotateCcw, Volume2} from 'lucide-react'
import {mix,stemsFor} from './studio.mjs'
import {instruments,pause} from '../../shared/music.mjs'
import * as sound from '../sound'
import type {Room} from '../protocol'

const bars=68
function peaks(samples:Float32Array){
  const step=Math.floor(samples.length/bars)
  const values=[]
  for(let i=0;i<bars;i++){
    let sum=0
    for(let n=i*step;n<(i+1)*step;n++)sum+=samples[n]*samples[n]
    values.push(Math.max(5,Math.min(96,Math.round(Math.sqrt(sum/step)*220))))
  }
  return values
}

function playBuffer(context:AudioContext, samples:Float32Array, sampleRate:number){
  const buffer=context.createBuffer(1,samples.length,sampleRate)
  buffer.getChannelData(0).set(samples)
  return buffer
}

type Part='both'|'solo'|'all'
type Segment={data:Float32Array;label:string}
export default function Deck({room}:{room:Room}){
  const {track,missing}=room.audio!
  const reveal=room.phase==='reveal'
  const enabled=useSyncExternalStore(sound.onChange,sound.isEnabled)
  const {sampleRate,full,reduced,solo}=useMemo(()=>{
    const {stems,sampleRate}=stemsFor(track)
    return {sampleRate,full:mix(stems),reduced:mix(stems,missing),solo:mix(stems,-1,missing)}
  },[track,missing])
  const [part,select]=useState<Part>(reveal?'solo':'both')
  const [intent,start]=useState(reveal?0:1)
  const [elapsed,elapsedAt]=useState(0)
  const [playing,setPlaying]=useState(false)
  const [locked,setLocked]=useState(false)
  const [silent,setSilent]=useState(false)
  const length=full.length/sampleRate
  const tracks=useMemo<Segment[]>(()=>{
    const band={data:full,label:'Full band'}
    if(part==='all')return [band]
    if(part==='solo')return [{data:solo,label:instruments[missing]+' only'}]
    return [band,{data:reduced,label:'One part missing'}]
  },[part,full,reduced,solo,missing])
  const wave=useMemo(()=>tracks.map(segment=>peaks(segment.data)),[tracks])
  const total=part==='both'?length*2+pause:length
  const completed=elapsed>=total
  useEffect(()=>{
    if(!intent||!enabled){setPlaying(false);return}
    const ctx=sound.getContext()
    if(!ctx){setLocked(true);return}
    let disposed=false
    let quieten=()=>{}
    const sources:AudioBufferSourceNode[]=[]
    let frame=0
    let last=-1
    async function begin(context:AudioContext){
      if(context.state!=='running'){
        // A browser can suspend sound on a page restored from the background.
        setLocked(true)
        await context.resume()
        if(disposed||sound.getContext()?.state!=='running')return
      }
      quieten=sound.playAloud()
      const bus=context.createGain()
      bus.gain.value=.78
      bus.connect(context.destination)
      const base=context.currentTime+.12
      tracks.forEach(({data},i)=>{
        const source=context.createBufferSource()
        source.buffer=playBuffer(context,data,sampleRate)
        source.connect(bus)
        source.start(base+i*(length+pause))
        sources.push(source)
      })
      setLocked(false)
      setSilent(false)
      setPlaying(true)
      function step(){
        if(disposed)return
        const elapsed=Math.max(0,context.currentTime-base)
        const display=Math.floor(elapsed*16)
        if(display!==last){
          last=display
          elapsedAt(Math.min(total,elapsed))
        }
        if(elapsed<total)frame=requestAnimationFrame(step)
        else {elapsedAt(total);setPlaying(false);bus.disconnect();quieten()}
      }
      frame=requestAnimationFrame(step)
    }
    void begin(ctx).catch(()=>{if(!disposed){setLocked(false);setSilent(true);setPlaying(false)}})
    const stopWhenHidden=()=>{if(document.hidden)start(0)}
    document.addEventListener('visibilitychange',stopWhenHidden)
    return ()=>{
      disposed=true
      document.removeEventListener('visibilitychange',stopWhenHidden)
      cancelAnimationFrame(frame)
      for(const source of sources){source.stop();source.disconnect()}
      quieten()
    }
  },[tracks,sampleRate,intent,enabled,length,total])
  function replay(mode:Part){
    if(!sound.enabled)sound.toggle()
    sound.unlock()
    elapsedAt(0)
    setSilent(false)
    select(mode)
    start(i=>i+1)
  }
  const action=!enabled?'Enable sound':locked?'Tap to play':playing?'Stop':completed?'Replay both':'Play both mixes'
  return <section className="mix-deck">
    <div className="mix-now">
      <Headphones/>{room.trackTitle}
      <span>{Math.ceil(elapsed)}s / {Math.ceil(total)}s</span>
    </div>
    <div className="mix-timeline">
      {wave.map((array,i)=>{
        const progress=Math.max(0,Math.min(1,(elapsed-i*(length+pause))/length))
        const active=playing&&progress>0&&progress<1
        return <div key={i} className={active?'on-air':''}>
          <div className="mix-wave" aria-hidden="true">
            {array.map((height,k)=><i key={k} className={k/bars<progress?'heard':''} style={{height:height+'%'}}/>)}
          </div>
          <div className="mix-part">{active&&<AudioLines/>}{tracks[i].label}</div>
        </div>
      })}
    </div>
    {silent&&<p role="status">Sound is unavailable. Try tapping Play or check the browser’s audio settings.</p>}
    <div className="transport">
      {playing?<button className="secondary" onClick={()=>start(0)}><Pause/>Stop</button>:
        reveal?<><button className="primary" onClick={()=>replay('solo')}><Play/>Hear {instruments[missing].toLowerCase()}</button>
          <button className="secondary" onClick={()=>replay('all')}><Headphones/>Full band</button></>:
        <button className={enabled&&!locked?'secondary':'primary'} onClick={()=>replay('both')}>
          {!enabled?<Volume2/>:completed?<RotateCcw/>:<Play/>}{action}
        </button>}
    </div>
  </section>
}
