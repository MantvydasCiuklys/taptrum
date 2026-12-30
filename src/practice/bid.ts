import {sellLots,validBid} from '../../shared/bids.mjs'
import type {Example} from './model'

const items=[{icon:'gem',name:'Star ruby'},{icon:'trophy',name:'Gold cup'},{icon:'key',name:'Castle key'}]
export const bid:Example={
  start:{auction:{items,tip:[2,1],range:[7,11,15],copies:1}},
  guide:room=>{
    if(room.phase==='play')return 'Tap + to bid. The highest bid wins, but a lower price leaves more profit.'
    const won=room.auction!.sales!.flatMap(({value,winners},i)=>
      winners.filter(w=>w.id==='you').map(w=>({...w,value,item:items[i].name.toLowerCase()})))
    const split=won.find(w=>w.split)
    if(split)return 'You tied for the '+split.item+'. The winners split the profit.'
    if(!won.length)return 'Outbid on all three! Try again with 7 on the key and 3 on the cup.'
    if(won.length>1)return 'You won two prizes. Each coin of profit earns 100 points.'
    const {value,item,bid}=won[0]
    return 'You paid '+bid+' for the '+item+' worth '+value+'. '+(bid>=value?'No profit this time.':'Each coin of profit earned 100 points.')
  },
  move:(room,move)=>{
    if(move.type!=='answer'||typeof move.value!=='string'||!validBid(move.value))return
    const answers={you:move.value,maya:'5,2,3',finn:'2,2,6',jo:'2,3,5'}
    const {sales,gains}=sellLots([11,7,15],1,answers)
    return {patch:{phase:'reveal',auction:{...room.auction!,sales},answer:move.value,answers},gain:gains.you}
  },
}
