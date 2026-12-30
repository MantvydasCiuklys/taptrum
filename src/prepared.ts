import {use} from 'react'

// React only sees a lazy import on its first render, even if the browser
// finished a speculative import seconds earlier. Keep the settled module
// too, so a warm screen mounts in the frame in which it was requested.
export function prepared<T extends object>(load:()=>Promise<T>){
  let module:T|undefined
  let pending:Promise<T>|undefined
  function preload(){
    pending??=load().then(value=>{
      module=value
      return value
    })
    return pending
  }
  function useModule(){
    // use() can be conditional. Only a genuinely cold screen suspends.
    return module??use(preload())
  }
  return {preload,useModule}
}
