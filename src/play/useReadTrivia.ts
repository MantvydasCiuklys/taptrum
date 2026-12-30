import {useEffect,useSyncExternalStore} from 'react'
import {useTriviaReader} from '../device'
import {onChange,isEnabled} from '../sound'
import type {Room} from '../protocol'
import {synth as engine,localVoices,useLocalVoice} from './localVoices'

// This board also handles secret votes. Build speech only from the public
// question or a result the server has already revealed. Do not use the DOM
// or a player's own answer, even when the host is playing too.
export function useReadTrivia(room:Room){
  const reader=useTriviaReader()
  const sound=useSyncExternalStore(onChange,isEnabled)
  const active=reader&&sound&&room.game==='quiz'&&!room.display&&!room.practice&&
    !room.watchOnly&&!room.pausedMs&&!room.flow&&room.stage!=='dispute'
  const ready=useLocalVoice(active)
  const prompt=room.phase==='play'?room.prompt:''
  const answer=room.phase==='reveal'&&room.correct!==undefined?room.choices?.[room.correct]:''
  const line=active&&ready&&(answer?'The answer is '+answer+'.':prompt)
  useEffect(()=>{
    const synth=engine
    if(!line||!synth||document.hidden)return
    const voices=localVoices()
    const voice=voices.find(v=>v.default)??voices[0]
    if(!voice)return
    let speaking=false
    let done=false
    function stop(){
      done=true
      clearTimeout(timer)
      if(speaking)synth?.cancel()
    }
    const hide=()=>{if(document.hidden)stop()}
    document.addEventListener('visibilitychange',hide)
    const timer=window.setTimeout(()=>{
      if(done||document.hidden||!isEnabled())return
      try{
        const speech=new SpeechSynthesisUtterance(line)
        speech.voice=voice
        speech.lang=voice.lang
        speech.rate=line.length>120?1.13:1.04
        speech.onend=speech.onerror=()=>{speaking=false}
        speaking=true
        synth.speak(speech)
      }catch{
        // The browser may require a fresh user gesture after backgrounding.
        speaking=false
      }
    },400)
    return ()=>{
      stop()
      document.removeEventListener('visibilitychange',hide)
    }
  },[line,room.round,room.gameInstance])
}
