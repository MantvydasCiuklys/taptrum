import type {Example} from './model'
import {availableBids,salePoints} from '../../shared/live-auction.mjs'

const value=14
export const auction:Example={
  start:{prompt:'A narrow box that rattles when rolled',sale:{
    price:8,buyer:'maya',tip:[11,18],bids:[{id:'maya',price:8},{id:'jo',price:5}],passed:['finn'],
  }},
  guide:room=>room.phase==='reveal'?'The buyer earns 100 per coin of profit. If they overpay, all rivals earn 300 each.':
    room.sale!.bids.some(bid=>bid.id==='you')?'Maya raised by one. Try to buy below the resale value, or drop out.':
      'Your estimate is private and always true. Bid 11 to test Maya, or drop out.',
  move:(room,m)=>{
    if(m.type!=='answer'||typeof m.value!=='number')return
    const {price,buyer,bids,passed}=room.sale!
    const bid=m.value
    if(bid&&!availableBids(price).includes(bid))return
    if(bid&&!bids.some(item=>item.id==='you')){
      const counter={id:'maya',price:bid+1}
      return {patch:{sale:{...room.sale!,buyer:'maya',price:counter.price,myBid:bid,bids:[counter,{id:'you',price:bid},...bids]}}}
    }
    const winner=bid?'you':buyer!
    return {patch:{phase:'reveal',sale:{price:bid||price,buyer:winner,value,bids,passed,myBid:bid||room.sale!.myBid,item:'A tin of hand-painted marbles'}},
      gain:salePoints('you',bid||price,winner,value)}
  }
}
