import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react'
import * as sound from '../sound'
import {decode,downsample,encode,sampleRate} from './boothAudio'

const quietMic='That take was too quiet. Move closer to the mic or try the sound pads.'
const micUnavailable='Mic unavailable. Check your browser permissions or try the sound pads.'
const noSound='Can’t play audio here. Listen on another device in the room.'
type Meter={seconds:number;bars:number[]}

export function useBooth(paused:boolean){
  const enabled=useSyncExternalStore(sound.onChange,sound.isEnabled)
  const context=useRef<AudioContext|null>(null)
  const processor=useRef<AudioWorkletNode|null>(null)
  const controller=useRef<AbortController|null>(null)
  const loaded=useRef<Promise<void>|null>(null)
  const [problem,warn]=useState('')
  const [playing,setPlaying]=useState<number>()
  const [meter,updateMeter]=useState<Meter>()

  const stop=useCallback(()=>{
    controller.current?.abort()
    controller.current=null
    processor.current=null
    updateMeter(undefined)
    setPlaying(undefined)
  },[])
  useEffect(()=>{
    function visibility(){if(document.hidden)stop()}
    window.addEventListener('pagehide',stop)
    document.addEventListener('visibilitychange',visibility)
    return ()=>{
      window.removeEventListener('pagehide',stop)
      document.removeEventListener('visibilitychange',visibility)
      controller.current?.abort()
      if(context.current)void context.current.close().catch(()=>{})
      context.current=null
      loaded.current=null
    }
  },[stop])
  useEffect(()=>{if(paused)stop()},[paused,stop])

  function activate(){
    stop()
    warn('')
    const active=new AbortController()
    controller.current=active
    const ctx=context.current??=new AudioContext()
    const ready=ctx.resume()
    return {ctx,ready,signal:active.signal}
  }

  async function play(clips:string[],start=0){
    if(!sound.enabled||document.hidden)return
    let request:AbortSignal|undefined
    try{
      const {ctx,ready,signal}=activate()
      request=signal
      // The booth has its own audio context. Follow this device's mute
      // control for playback while leaving a recording undisturbed.
      const unwatch=sound.onChange(()=>{if(!sound.enabled)stop()})
      signal.addEventListener('abort',unwatch,{once:true})
      await ready
      function next(offset:number){
        if(signal.aborted)return
        if(!clips[offset]){stop();return}
        try{
          const samples=decode(clips[offset])
          const buffer=ctx.createBuffer(1,samples.length,sampleRate)
          buffer.copyToChannel(samples,0)
          const src=ctx.createBufferSource(),gain=ctx.createGain()
          src.buffer=buffer
          // Cap both peak gain and average energy. A sustained buzz should
          // not blast the room when it follows a short, quiet recording.
          let energy=0
          for(const level of samples)energy+=level*level
          gain.gain.value=Math.min(.65,.13/Math.max(.001,Math.sqrt(energy/samples.length)))
          src.connect(gain).connect(ctx.destination)
          const halt=()=>{src.onended=null;src.stop();src.disconnect();gain.disconnect()}
          signal.addEventListener('abort',halt,{once:true})
          src.onended=()=>{
            signal.removeEventListener('abort',halt)
            src.disconnect()
            gain.disconnect()
            next(offset+1)
          }
          if(offset){
            // The gap separates two takes. Send the TV cue when the next
            // clip starts so a short take never looks like the previous one.
            const nextCue=window.setTimeout(()=>{
              if(!signal.aborted)setPlaying(start+offset)
            },280)
            signal.addEventListener('abort',()=>clearTimeout(nextCue),{once:true})
          }else setPlaying(start)
          src.start(ctx.currentTime+(offset ? .28 : 0))
        }catch{stop();warn(noSound)}
      }
      next(0)
    }catch{if(!request?.aborted){stop();warn(noSound)}}
  }

  async function record(save:(audio:string)=>void){
    let signal:AbortSignal|undefined
    try{
      const active=activate()
      signal=active.signal
      const {ctx,ready}=active
      updateMeter({seconds:-1,bars:[]})
      await ready
      if(signal.aborted)return
      if(!ctx.audioWorklet||!navigator.mediaDevices?.getUserMedia)throw Error()
      loaded.current??=ctx.audioWorklet.addModule('/booth-capture.js').catch(error=>{loaded.current=null;throw error})
      await loaded.current
      if(signal.aborted)return
      const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true},video:false})
      const release=()=>stream.getTracks().forEach(track=>track.stop())
      if(signal.aborted){release();return}
      signal.addEventListener('abort',release,{once:true})
      const source=ctx.createMediaStreamSource(stream)
      const capture=new AudioWorkletNode(ctx,'booth-capture')
      processor.current=capture
      const interrupted=()=>{if(!active.signal.aborted){stop();warn(micUnavailable)}}
      const timeout=window.setTimeout(interrupted,4500)
      signal.addEventListener('abort',()=>{
        clearTimeout(timeout)
        source.disconnect()
        capture.disconnect()
        capture.port.close()
      },{once:true})
      capture.onprocessorerror=interrupted
      capture.port.onmessage=({data})=>{
        if(active.signal.aborted)return
        if(data.frames){
          stop()
          const samples=downsample(data.frames,ctx.sampleRate)
          if(samples.length<sampleRate/4||!samples.some(n=>Math.abs(n)>.003)){warn(quietMic);return}
          save(encode(samples))
        }else{
          updateMeter(m=>({seconds:data.seconds,bars:[...(m?.bars??[]).slice(-41),Math.min(1,Math.sqrt(data.peak)*2)]}))
        }
      }
      source.connect(capture).connect(ctx.destination)
      updateMeter({seconds:0,bars:[]})
    }catch{
      if(!signal?.aborted){stop();warn(micUnavailable)}
    }
  }
  return {record,finish:()=>processor.current?.port.postMessage('stop'),meter,stop,playing,play,problem,enabled}
}
