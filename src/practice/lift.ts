import {liftPayout} from '../../shared/lift.mjs'
import type {Example} from './model'

const floors=[
  {name:'Lobby',limit:0,points:200},
  {name:'Arcade',limit:2,points:500,deal:{kind:'full' as const,count:2,bonus:300}},
  {name:'Rooftop',limit:1,points:1000},
]

export const lift:Example={
  start:{lift:{floors,double:false}},
  guide:room=>room.phase==='play'?'Pick a floor. Maya says she’s going to the lobby. Do you believe her?':
    room.answer===2?'Maya bluffed! You both chose the rooftop. Only one rider would have scored.':
      room.answer===1?'You and Finn filled the arcade. You each get 500 points plus the 300-point bonus.':
        'The lobby always pays. Maya bluffed and took the rooftop alone.',
  move:(_,move)=>{
    if(move.type!=='answer'||typeof move.value!=='number')return
    const answers={you:move.value,jo:0,maya:2,finn:1}
    const gain=liftPayout(floors,Object.values(answers),move.value)
    return {gain,patch:{phase:'reveal',answer:move.value,answers}}
  },
}
