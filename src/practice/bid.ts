import {sellLots,validBid} from '../../shared/bids.mjs'
import type {Example} from './model'

const items=[{icon:'gem',name:'Star ruby'},{icon:'trophy',name:'Gold cup'},{icon:'key',name:'Castle key'}]
export const bid:Example={
  start:{auction:{items,tip:[2,1],range:[7,11,15],copies:1}},
  guide:room=>room.phase==='play'?'Highest bid wins. Earn 100 points per coin of profit.':
    'The key was worth 15. A winning bid of 7 earns 800 points before any split.',
  move:(room,move)=>{
    if(move.type!=='answer'||typeof move.value!=='string'||!validBid(move.value))return
    const answers={you:move.value,maya:'5,2,3',finn:'2,2,6',jo:'2,4,4'}
    const {sales,gains}=sellLots([11,7,15],1,answers)
    return {patch:{phase:'reveal',auction:{...room.auction!,sales},answer:move.value,answers},gain:gains.you}
  },
}
