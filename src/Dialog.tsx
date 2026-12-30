import {createContext,useContext,useId,useLayoutEffect,useRef,type ComponentProps,type ReactNode} from 'react'
import {X} from 'lucide-react'
import {closeOnBack,protectChanges} from './backButton'

const Heading=createContext<{id?:string;tools?:ReactNode}>({})

export function ModalTitle(props:ComponentProps<'h2'>){
  const {id,tools}=useContext(Heading)
  const title=<h2 {...props} id={id}/>
  return tools?<div className="dialog-heading">{title}{tools}</div>:title
}

type DialogProps={children:ReactNode;close:()=>void;className?:string;pinned?:boolean;tools?:ReactNode;dirty?:boolean}
export function Modal({children,close,className,pinned,tools,dirty}:DialogProps){
  const ref = useRef<HTMLDialogElement>(null)
  const id=useId()
  const backdrop=useRef(false)
  function outside(e:React.MouseEvent<HTMLDialogElement>){
    if(e.target!==ref.current)return false
    const r=e.currentTarget.getBoundingClientRect()
    return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom
  }
  // Close while the element is still mounted so the browser restores
  // focus to the control that opened it, including in nested dialogs.
  useLayoutEffect(()=>{
    const dialog = ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  const latest=useRef(close)
  latest.current=close
  useLayoutEffect(()=>closeOnBack(()=>latest.current()),[])
  useLayoutEffect(()=>dirty?protectChanges():undefined,[dirty])
  const dismiss=<button type="button" className="dismiss icon" aria-label="Close" onClick={close}><X/></button>
  return <dialog ref={ref} className={className} aria-labelledby={id} data-pinned={pinned||undefined}
    onCancel={e=>{
      // React also dispatches cancel to a parent dialog across a portal.
      // Escape should dismiss only the dialog at the top of the stack.
      e.preventDefault()
      e.stopPropagation()
      close()
    }}
    onPointerDown={e=>{backdrop.current=outside(e)}}
    onClick={e=>{if(backdrop.current&&outside(e))close()}}>
    <div className="dialog-content">
      {!pinned&&dismiss}
      <Heading.Provider value={{id,tools:pinned?<>{tools}{dismiss}</>:undefined}}>
        {children}
      </Heading.Provider>
    </div>
  </dialog>
}
