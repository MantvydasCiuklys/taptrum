import {useSyncExternalStore} from 'react'
import {supported} from './pocket/register'

interface Prompt extends Event{
  prompt():Promise<void>
  userChoice:Promise<{outcome:'accepted'|'dismissed'}>
}

const listeners=new Set<()=>void>()
let prompt:Prompt|undefined
let installed=false
let running=false

function notify(){for(const listener of listeners)listener()}
function subscribe(cb:()=>void){
  listeners.add(cb)
  return ()=>{listeners.delete(cb)}
}
function current(){
  if(!supported())return 'hidden'
  if(installed)return 'installed'
  if(running)return 'installing'
  if(prompt)return 'available'
  if(/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))return 'apple'
  if(/Android/.test(navigator.userAgent))return 'android'
  return 'hidden'
}
export function listenForInstall(){
  if(!supported())return
  const standalone=window.matchMedia('(display-mode: standalone)')
  const isApp=()=>standalone.matches||(navigator as Navigator&{standalone?:boolean}).standalone===true
  installed=isApp()
  window.addEventListener('appinstalled',()=>{installed=true;prompt=undefined;notify()})
  standalone.addEventListener?.('change',()=>{installed=isApp();notify()})
  window.addEventListener('beforeinstallprompt',event=>{
    if(installed)return
    event.preventDefault()
    prompt=event as Prompt
    notify()
  })
}
export function useInstall(){return useSyncExternalStore(subscribe,current)}
export async function requestInstall(){
  if(!prompt||installed||running)return
  const request=prompt
  prompt=undefined
  running=true
  notify()
  try{
    await request.prompt()
    const response=await request.userChoice
    if(response.outcome==='accepted')installed=true
    return response.outcome
  }catch{return}
  finally{running=false;notify()}
}
