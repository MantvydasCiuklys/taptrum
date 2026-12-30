import {useEffect,useState} from 'react'

export const synth=typeof window!=='undefined'&&'speechSynthesis' in window?window.speechSynthesis:null
export function localVoices(){
  try{
    if(typeof SpeechSynthesisUtterance==='undefined')return []
    return synth?.getVoices().filter(v=>v.localService&&/^en\b/i.test(v.lang))??[]
  }catch{return []}
}

// The voice list loads asynchronously in Chromium. Do not poll devices
// without a voice, or fall back to a network voice.
export function useLocalVoice(active=true){
  const [ready,setReady]=useState(()=>active&&!!localVoices().length)
  useEffect(()=>{
    if(!active)return
    const refresh=()=>setReady(!!localVoices().length)
    refresh()
    synth?.addEventListener?.('voiceschanged',refresh)
    return ()=>synth?.removeEventListener?.('voiceschanged',refresh)
  },[active])
  return ready
}
