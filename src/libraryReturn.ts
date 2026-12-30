import {useLayoutEffect} from 'react'
import {needs,type Options} from './filters'

// Keep return navigation private to this tab. The in-room picker is a
// different view and must never overwrite where the host was browsing.
const key='taptrum-library-return'
type View={query:string;tag:string;sort:string;preferences:Options;editing?:boolean}
type Snapshot=View & {top:number;left:number;shelves?:Record<string,number>}
let fallback:Snapshot|undefined

export function returnView(){
  let state=fallback
  try{
    const raw=sessionStorage.getItem(key)
    if(raw)state=JSON.parse(raw)
  }catch{/* Storage is optional. */}
  if(!state||typeof state.query!=='string'||typeof state.tag!=='string'||typeof state.sort!=='string'||
    !Number.isFinite(state.top)||!Number.isFinite(state.left))return
  const p=state.preferences
  if(!p||!Number.isInteger(p.size)||p.size<0||p.size>12||!Number.isInteger(p.maxMinutes)||p.maxMinutes<0||
    !Array.isArray(p.needs)||!p.needs.every(k=>needs.some(rule=>rule.key===k)))return
  return state
}

export function useLibraryReturn(home:boolean,initial:Snapshot|undefined,view:View,busy:boolean){
  useLayoutEffect(()=>{
    if(!initial)return
    fallback=undefined
    try{sessionStorage.removeItem(key)}catch{/* No persistent storage. */}
    const row=document.querySelector('.library .arrivals')
    if(row)row.scrollLeft=initial.left||0
    // On small screens each shelf can be swiped independently. Shelves
    // move as recently played games change, so remember them by name.
    for(const shelf of document.querySelectorAll<HTMLElement>('.library .deck[data-shelf]')){
      const left=initial.shelves?.[shelf.dataset.shelf!]
      if(typeof left==='number'&&Number.isFinite(left))shelf.scrollLeft=left
    }
    window.scrollTo({top:initial.top||0,behavior:'instant'})
  },[initial])

  function remember(){
    if(!home)return
    const shelves:Record<string,number>={}
    for(const shelf of document.querySelectorAll<HTMLElement>('.library .deck[data-shelf]')){
      if(shelf.scrollLeft)shelves[shelf.dataset.shelf!]=shelf.scrollLeft
    }
    fallback={...view,top:window.scrollY,left:document.querySelector('.library .arrivals')?.scrollLeft??0,shelves}
    try{sessionStorage.setItem(key,JSON.stringify(fallback))}catch{/* In-memory fallback. */}
  }
  useLayoutEffect(()=>{
    if(!home)return
    // Busy also covers joining from the header. The room resets scroll
    // before unmount, so capture the position when the request starts.
    // A create acknowledgement can arrive one render before the room.
    // Consume this snapshot only once the library actually remounts.
    if(busy)remember()
    window.addEventListener('pagehide',remember)
    return ()=>window.removeEventListener('pagehide',remember)
  },[home,busy,view.query,view.tag,view.sort,view.preferences,view.editing])
  return remember
}
