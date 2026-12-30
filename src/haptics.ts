import {isEnabled} from './sound'
import {hapticsOff} from './device'
import type {Room} from './protocol'
import {nextStep} from './play/round'

// People look at the TV and miss what their own phone wants. A short buzz
// helps where the browser allows it. Muting the phone turns this off too.
export function nudge(pattern:number|number[]){
  if(!isEnabled()||hapticsOff()||document.hidden)return
  // Browsers refuse, and log it, until this page has been tapped.
  if(navigator.userActivation?.hasBeenActive===false)return
  try{navigator.vibrate?.(pattern)}catch{/* Optional everywhere. */}
}

// Something to do on this phone right now.
export function isWaitingOnMe(room:Room){
  const me=room.players.find(p=>p.id===room.me)
  return room.phase==='play'&&!room.pausedMs&&!!me&&me.eligible!==false&&!me.answered&&!!nextStep(room).status
}

export function nudgeForTurn(room:Room){
  if(room.me!=='host'&&isWaitingOnMe(room))nudge(40)
}
