import {useSyncExternalStore} from 'react'
import {currentSeat} from './seats'
import type {Game} from './protocol'

// The build validates the key against the selected environment. Never mount
// Clerk on another host, including a LAN address used to join a local game.
declare const __CLERK_ORIGIN__: string | null
export const accountsAvailable = import.meta.env.VITE_ACCOUNTS_ENABLED === 'true'
  && (__CLERK_ORIGIN__ === null
    ? !!import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.startsWith(import.meta.env.PROD ? 'pk_live_' : 'pk_test_')
    : location.origin === __CLERK_ORIGIN__)

export type Group={id:string;name:string;usedAt?:number}
export type Member={id:string;name:string;avatar:number}
export type Standing=Member&{wins:number;games:number;nights:number}
export type PastNight={id:string;startedAt:number;people:{name:string;wins:number}[];games:{game:Game;winners:string[]}[]}
export type Details={group:Group;standings:Standing[];nights:PastNight[]}
export const groupSearch=(text:string)=>text.trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
type Reply<T>=({ok:true}&T)|{ok:false;error:string}
export type GetToken=()=>Promise<string|null>

export async function groupCall<T>(action:string,data:object={},token?:string|null):Promise<Reply<T>>{
  try{
    const response=await fetch('/api/groups/'+action,{
      method:'POST',signal:AbortSignal.timeout(8000),body:JSON.stringify(data),
      headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    })
    return await response.json()
  }catch{return {ok:false,error:'Couldn’t reach Taptrum. Please try again.'}}
}
export function seatCall<T>(action:string,data:object={},token?:string|null){
  const seat=currentSeat()
  return groupCall<T>(action,{...data,code:seat?.code,token:seat?.token},token)
}

function shared<T>(value:T){
  const listeners=new Set<()=>void>()
  const subscribe=(listener:()=>void)=>{
    listeners.add(listener)
    return ()=>{listeners.delete(listener)}
  }
  return {
    get:()=>value,
    set(next:T){value=next;listeners.forEach(listener=>listener())},
    use:()=>useSyncExternalStore(subscribe,()=>value),
  }
}
// Clerk only exists around the account button. Share its session with the
// library, which otherwise renders without waiting for it.
export const session=shared<GetToken|null>(null)
export const chosenGroup=shared<Group|null>(null)
export const saver=shared(false)

// Signing in with Google leaves the page. Come back to the same step.
const returnKey='taptrum-saving-group'
export function returnToSaving(code:string|null){
  try{
    if(code)sessionStorage.setItem(returnKey,code)
    else sessionStorage.removeItem(returnKey)
  }catch{}
}
export function wasSaving(code:string){
  try{return sessionStorage.getItem(returnKey)===code}catch{return false}
}
