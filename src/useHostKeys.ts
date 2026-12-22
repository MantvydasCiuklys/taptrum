import {useEffect,useRef} from 'react'
import {nextStep} from './play/round'
import type {Action,Room} from './protocol'

const ahead=new Set([' ','ArrowRight','PageDown'])

// What a key does for the shared screen. Moving on only works where nobody
// can lose an answer, so a stray tap never cuts a round short.
export function hostKey(key:string,room:Room):Action|undefined{
  if(room.me!=='host'||room.display)return
  if(room.pausedMs)return ahead.has(key)||key==='p'?{type:'unpause'}:undefined
  if(key==='p')return room.phase==='play'&&room.canPause?{type:'pause'}:undefined
  if(!ahead.has(key))return
  if(room.phase==='intro')return {type:'begin'}
  if(room.phase==='reveal'&&room.game!=='relay')return {type:nextStep(room).action}
}

// Space, the right arrow and presentation clickers move the game along from
// a laptop. P pauses it.
export function useHostKeys(room:Room,busy:boolean,action:(move:Action)=>void){
  const shown=useRef(0)
  useEffect(()=>{shown.current=performance.now()},[room.position])
  useEffect(()=>{
    function press(event:KeyboardEvent){
      if(event.repeat||busy||event.ctrlKey||event.metaKey||event.altKey)return
      if(document.querySelector('dialog[open]'))return
      if((event.target as HTMLElement).closest('input,textarea,select,button,a,summary,[tabindex],[contenteditable]'))return
      const move=hostKey(event.key.length===1?event.key.toLowerCase():event.key,room)
      if(!move)return
      event.preventDefault()
      // Results can land just as somebody reaches for the key.
      if(performance.now()-shown.current>600)action(move)
    }
    window.addEventListener('keydown',press)
    return ()=>window.removeEventListener('keydown',press)
  },[room,busy,action])
}
