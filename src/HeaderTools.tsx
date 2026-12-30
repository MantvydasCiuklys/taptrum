import {useEffect,useId,useRef,useState,type ReactNode} from 'react'
import {Ellipsis} from 'lucide-react'

// Keep account and sound controls mounted across rotations. On small
// screens, a disclosure gives them room for full labels and touch targets.
export default function HeaderTools({children,compact}:{children:ReactNode;compact:boolean}){
  const [open,setOpen]=useState(false)
  const group=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  const id=useId()
  useEffect(()=>{
    if(!open)return
    const dismiss=(e:Event)=>{
      if(!group.current?.contains(e.target as Node))setOpen(false)
    }
    const inRoom=!!group.current?.closest('.in-room')
    const wide=matchMedia(inRoom?'(min-width:1081px)':'(min-width:761px)')
    const reset=()=>setOpen(false)
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('focusin',dismiss)
    wide.addEventListener('change',reset)
    return ()=>{
      document.removeEventListener('pointerdown',dismiss)
      document.removeEventListener('focusin',dismiss)
      wide.removeEventListener('change',reset)
    }
  },[open])
  if(!compact)return children
  function close(){
    trigger.current?.focus({preventScroll:true})
    setOpen(false)
  }
  return <div ref={group} className="library-tools" onKeyDown={e=>{
    if(open&&e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
  }}>
    <button ref={trigger} className="icon tools-button" aria-label="More options"
      aria-controls={id} aria-expanded={open} onClick={()=>setOpen(!open)}><Ellipsis/></button>
    <div id={id} className={'tool-actions'+(open?' open':'')} onClickCapture={e=>{
      // Move focus before opening a dialog so it can return to the toggle.
      if(open&&(e.target as HTMLElement).closest('button.icon,button.head-help'))close()
    }}>{children}</div>
  </div>
}
