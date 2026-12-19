import {pictures} from '../shared/plot.mjs'
import {belongings} from '../shared/shelf.mjs'
import {check} from './validation.mjs'

const places=new Set(pictures.filter(p=>p.pack==='places').map(p=>p.id))
const items=new Set(belongings.map(p=>p.id))
const includes=(card,id)=>card.from===id||card.by===id

// Cards live only in this lobby. One open offer per person and a single
// stamp per pair keep even a full room bounded to 12 offers and 66 cards.
export function postcards(room,ready){
  const wall=room.postcards??[]
  const offers=room.players.filter(p=>p.postcard&&ready(p)).map(p=>p.postcard)
  if(wall.length||offers.length)return {wall,offers}
}

export function forgetPostcards(room,player){
  delete player.postcard
  if(room.postcards)room.postcards=room.postcards.filter(card=>!includes(card,player.id))
}

export function makePostcard(room,player,action,ready){
  check(room.phase==='lobby'&&room.players.includes(player)&&ready(player),'Join the lobby to make a postcard.')
  if(action.kind==='cancel'){
    delete player.postcard
    return
  }
  if(action.kind==='offer'){
    check(places.has(action.place)&&!player.postcard,'Choose one destination.')
    room.nextPostcard=(room.nextPostcard??0)+1
    player.postcard={from:player.id,place:action.place,id:room.nextPostcard}
    return
  }
  check(action.kind==='post'&&items.has(action.item),'Choose something to pack.')
  const partner=room.players.find(p=>p.postcard&&p.postcard.id===action.id&&ready(p))
  check(partner&&partner!==player,'That trip has already left.')
  const wall=room.postcards??=[]
  check(!wall.some(c=>includes(c,player.id)&&includes(c,partner.id)),'You already made a postcard together.')
  check(!wall.some(c=>c.place===partner.postcard.place&&c.item===action.item),'That postcard is already on the wall.')
  wall.unshift({...partner.postcard,by:player.id,item:action.item})
  delete partner.postcard
  delete player.postcard
}
