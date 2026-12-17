import type {Example} from './model'
import type {TaxiState} from '../play/taxiTypes'
import {flightTarget} from '../../shared/taxi.mjs'

const road=['Pine','Lake','King']
const crew=['you','maya','finn','jo'].map((id,control)=>({id,control}))

export const taxi:Example={
  start:{taxi:{road,crew,job:{control:0,values:[0,1,2],map:['Terminal A','Terminal D','Terminal B']}}},
  guide:room=>room.phase==='play'?
    'Maya calls out “Terminal B!” Tell everyone which street to use, then steer the taxi.':
    `In a full game you’ll switch controls at each junction. Get ${flightTarget}% right together to catch the flight.`,
  move:(_,move)=>{
    if(move.type!=='answer'||typeof move.value!=='number')return
    const turn=move.value
    const taxi:TaxiState={road,crew,target:2,destination:'Terminal B',
      results:crew.map((seat,i)=>({...seat,answer:i===0?turn:1,correct:i===0?2:1}))}
    const perfect=Number(turn===2)
    return {patch:{phase:'reveal',taxi,team:{hits:3+perfect,total:4,perfect}}}
  },
}
