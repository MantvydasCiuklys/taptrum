import {useSyncExternalStore} from 'react'
import {restore,store} from './preferences'

// These choices stay on this device. Never copy them into a room, a saved
// lineup or a profile, even when the host moves to another seat.
const key='device'
export type DeviceOptions={steady:boolean;contrast:boolean;quiet:boolean;battery:boolean;cue:boolean;still:boolean;reader:boolean}
const read=():DeviceOptions=>{
  const saved=restore<Partial<DeviceOptions>|null>(key,null)
  return {
    steady:saved?.steady===true,contrast:saved?.contrast===true,quiet:saved?.quiet===true,
    battery:saved?.battery===true,cue:saved?.cue===true,still:saved?.still===true,reader:saved?.reader===true,
  }
}

const motion=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):undefined
const strong=typeof matchMedia==='function'?matchMedia('(prefers-contrast: more)'):undefined
let settings=read()
const listeners=new Set<()=>void>()
function apply(){
  if(typeof document==='undefined')return
  const html=document.documentElement
  html.toggleAttribute('data-steady',settings.steady)
  html.toggleAttribute('data-contrast',settings.contrast||!!strong?.matches)
  html.toggleAttribute('data-turn-cue',settings.cue)
}
function refresh(){
  apply()
  for(const f of listeners)f()
}
apply()
motion?.addEventListener?.('change',refresh)
strong?.addEventListener?.('change',refresh)
if(typeof window!=='undefined')window.addEventListener('storage',event=>{
  if(event.key!==null&&event.key!=='taptrum-'+key)return
  settings=read()
  refresh()
})

function listen(fn:()=>void){
  listeners.add(fn)
  return ()=>{listeners.delete(fn)}
}
export function updateDevice(keyName:keyof DeviceOptions,value:boolean){
  settings={...settings,[keyName]:value}
  const saved=store(key,settings)
  refresh()
  return saved
}
export function reduceMotion(){return settings.steady||!!motion?.matches}
export function hapticsOff(){return settings.quiet}
const stillArt=()=>reduceMotion()||settings.still
const batteryMode=()=>settings.battery
export const useStillArt=()=>useSyncExternalStore(listen,stillArt)
export const useBatteryMode=()=>useSyncExternalStore(listen,batteryMode)
export const useTriviaReader=()=>useSyncExternalStore(listen,()=>settings.reader)
export const useDeviceOptions=()=>useSyncExternalStore(listen,()=>settings)
export const useSystemMotion=()=>useSyncExternalStore(listen,()=>!!motion?.matches)
export const useSystemContrast=()=>useSyncExternalStore(listen,()=>!!strong?.matches)
