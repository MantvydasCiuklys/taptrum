import {lazy,Suspense,useState} from 'react'
import {ScanLine} from 'lucide-react'
import {createPortal} from 'react-dom'
import {Modal,ModalTitle} from './Dialog'
import type {CodeKind} from './scanCode'

const Reader=lazy(()=>import('./QRReader'))
export function ScanButton({kind,accept,busy,switchTo}:{kind:CodeKind;accept:(code:string)=>void;busy:boolean;switchTo?:(code:string)=>void}){
  const [open,setOpen]=useState(false)
  const title=kind==='tv'?'Scan TV code':'Scan room code'
  return <>
    <button type="button" className="scan-button" aria-haspopup="dialog" aria-label={title} title={title}
      disabled={busy} onClick={()=>setOpen(true)}><ScanLine/><span>Scan</span></button>
    {open&&createPortal(<Modal className="qr-reader" pinned close={()=>setOpen(false)}>
      <ModalTitle>{title}</ModalTitle>
      <Suspense fallback={<p role="status">Opening scanner…</p>}>
        <Reader kind={kind} accept={value=>{setOpen(false);accept(value)}} close={()=>setOpen(false)}
          switchTo={switchTo&&((value)=>{if(!busy){setOpen(false);switchTo(value)}})}/>
      </Suspense>
    </Modal>,document.body)}
  </>
}
