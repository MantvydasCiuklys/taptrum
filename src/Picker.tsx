import {useEffect, useRef, useState, type ReactNode} from 'react'
import {Check, ChevronDown} from 'lucide-react'
import './picker.css'
import {
  autoUpdate, flip, FloatingFocusManager, FloatingPortal, hide, offset, shift, size,
  useClick, useDismiss, useFloating, useInteractions, useListNavigation, useRole, useTypeahead,
} from '@floating-ui/react'

type Props<T extends number|string> = {
  label:string
  className:string
  options:{value:T;label:string}[]
  value:T
  onChange:(value:T)=>void
  icon?:ReactNode
  caption?:string
  disabled?:boolean
  numbers?:boolean
  align?:'start'|'end'
}

export function Picker<T extends number|string>({
  label,className,options,value,onChange,icon,caption,disabled,numbers,align='end',
}:Props<T>){
  const [open,setOpen]=useState(false)
  const [active,setActive]=useState<number|null>(null)
  const items=useRef<(HTMLButtonElement|null)[]>([])
  const labels=useRef<string[]>([])
  const selected=options.findIndex(option=>option.value===value)
  const selectedIndex=selected<0?null:selected
  const {refs,context,floatingStyles,middlewareData,isPositioned}=useFloating<HTMLButtonElement>({
    open,onOpenChange:(next,event,reason)=>{
      // Escape dismisses the picker first, leaving its parent dialog open.
      if(reason==='escape-key')event?.preventDefault()
      setOpen(next)
    },placement:align==='end'?'bottom-end':'bottom-start',strategy:'fixed',
    whileElementsMounted:autoUpdate,
    middleware:[
      offset(8),flip({padding:10}),shift({padding:10}),hide(),
      size({padding:10,apply({availableHeight,elements}){
        elements.floating.style.maxHeight=Math.min(innerWidth<600?600:384,Math.max(0,availableHeight))+'px'
      }}),
    ],
  })
  const hidden=middlewareData.hide?.referenceHidden
  useEffect(()=>{
    if(disabled||hidden)setOpen(false)
  },[disabled,hidden])
  useEffect(()=>{labels.current=options.map(option=>option.label)},[options])
  const click=useClick(context)
  const dismiss=useDismiss(context)
  const role=useRole(context,{role:'select'})
  const navigation=useListNavigation(context,{
    listRef:items,activeIndex:active,onNavigate:setActive,selectedIndex,focusItemOnOpen:true,
    // The full-width reset sits above three rows of four player counts.
    cols:numbers?4:1,orientation:numbers?'both':'vertical',
    itemSizes:numbers?options.map((_,i)=>({width:i?1:4,height:1})):undefined,
  })
  const typeahead=useTypeahead(context,{
    listRef:labels,activeIndex:active,selectedIndex,enabled:open,onMatch:setActive,
  })
  const {getReferenceProps,getFloatingProps,getItemProps}=useInteractions([click,dismiss,role,navigation,typeahead])
  return <>
    <button type="button" className={'picker-trigger '+className} disabled={disabled}
      ref={refs.setReference} aria-label={label} aria-description={options[selected]?.label} {...getReferenceProps()}>
      {icon}<span>{caption??options[selected]?.label}</span><ChevronDown/>
    </button>
    {open&&<FloatingPortal root={refs.domReference.current?.closest('dialog')??document.body}>
      <FloatingFocusManager context={context} modal={false} initialFocus={-1}>
        <div ref={refs.setFloating} className={'picker-menu'+(numbers?' player-options':'')}
          style={{...floatingStyles,visibility:isPositioned?'visible':'hidden'}} aria-label={label} {...getFloatingProps()}>
          {options.map((option,i)=><button type="button" key={option.value}
            ref={element=>{items.current[i]=element}} tabIndex={active===i?0:-1}
            {...getItemProps({
              active:active===i,selected:selected===i,'aria-label':option.label,
              onClick:()=>{
                setOpen(false)
                if(i!==selected)onChange(option.value)
              },
            })}>
            {numbers&&i>0?option.value:<>{option.label}{selected===i&&<Check/>}</>}
          </button>)}
        </div>
      </FloatingFocusManager>
    </FloatingPortal>}
  </>
}
