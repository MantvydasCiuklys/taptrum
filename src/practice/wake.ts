import {raceLeg} from '../../shared/wake.mjs'
import type {Example} from './model'

const boats=['you','maya','finn','jo'].map(id=>({id,position:0,used:[]}))
const hand=[3,4,6]
const ferry={stops:[4,7]}

export const wake:Example={
  start:{wake:{boats,hand,ferry}},
  guide:room=>room.phase==='play'?
    'Jo will stop at 5. Pick 4 for a sure wake, or try the ferry.':
    room.answer===6?'The ferry went to 4. Stopping one behind Jo would have earned you 12.':
    room.answer===3?'You caught the ferry. It picks one of two stops after everyone locks in.':
    'You caught Jo’s wake. Only the first stops count, before any boosts.',
  move:(room,move)=>{
    if(move.type!=='answer'||typeof move.value!=='number'||!hand.includes(move.value))return
    const moves=raceLeg(boats,{you:move.value,maya:2,finn:6,jo:5},4)
    const gain=moves[0].to*100
    return {patch:{phase:'reveal',wake:{boats,moves,ferry:{...ferry,at:4}},answer:move.value},gain}
  },
}
