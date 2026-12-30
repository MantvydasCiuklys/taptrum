import type {MouseEvent} from 'react'

// Reset switches itself off, and keyboard focus would go with it. Send it to
// the first choice instead, where the next try begins.
export function startOver(event:MouseEvent<HTMLButtonElement>){
  if(document.activeElement!==event.currentTarget)return
  document.querySelector<HTMLElement>('.gameplay button:not(:disabled)')?.focus({preventScroll:true})
}
