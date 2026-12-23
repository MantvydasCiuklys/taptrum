import {useLayoutEffect,useState,type ReactNode} from 'react'
import {createPortal} from 'react-dom'

// An open dialog covers the rest of the page and switches it off, so a
// message about what someone just did in one has to appear inside it.
export function Toast({children}:{children:ReactNode}){
  const [dialog,place]=useState<Element|null>(null)
  useLayoutEffect(()=>{
    const open=document.querySelectorAll('dialog[open]')
    const top=open[open.length-1]??null
    place(top)
    // The dialog may close while its message is still worth reading.
    const back=()=>place(null)
    top?.addEventListener('close',back)
    return ()=>top?.removeEventListener('close',back)
  },[])
  const toast=<div className="toast" role="status">{children}</div>
  return dialog?createPortal(toast,dialog):toast
}
