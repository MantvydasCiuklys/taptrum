import {useLayoutEffect,useRef,type ReactNode} from 'react'
import {X} from 'lucide-react'

type DialogProps={children:ReactNode;close:()=>void;className?:string;titleId?:string}
export function Modal({children,close,className,titleId='modal-title'}:DialogProps){
  const ref = useRef<HTMLDialogElement>(null)
  // Close while the element is still mounted so the browser restores
  // focus to the control that opened it, including in nested dialogs.
  useLayoutEffect(()=>{
    const dialog = ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog ref={ref} className={className} aria-labelledby={titleId}
    onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===ref.current) close()}}>
    <div className="dialog-content">
      <button className="dismiss icon" aria-label="Close" onClick={close}><X/></button>
      {children}
    </div>
  </dialog>
}
