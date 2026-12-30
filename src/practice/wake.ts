import {raceLeg} from '../../shared/wake.mjs'
import type {Example} from './model'

const boats=['you','maya','finn','jo'].map(id=>({id,position:0,used:[]}))
const hand=[3,4,6]

export const wake:Example={
  start:{wake:{boats,hand}},
  guide:room=>room.phase==='play'?
    'Jo will play 5. Try 4 to catch her wake and sail 12 spaces.':
    room.answer===6?'Playing 4 would have put you one behind Jo for a ride to 12.':
    'Only the first stops count. Even two boats ahead give you just one boost.',
  move:(room,move)=>{
    if(move.type!=='answer'||typeof move.value!=='number'||!hand.includes(move.value))return
    const moves=raceLeg(boats,{you:move.value,maya:3,finn:4,jo:5})
    const gain=moves[0].to*100
    return {patch:{phase:'reveal',wake:{boats,moves},answer:move.value},gain}
  },
}
