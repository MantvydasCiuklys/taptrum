import type {Example} from './model'
import {receiptBallot,receiptPoints,validOffer} from '../../shared/receipt.mjs'

const receipt={label:'Art fair',year:2019,unit:1000}
const price=120
const ballotFor=(amount:number)=>receiptBallot([
  {id:'you',amount},{id:'maya',amount:35},{id:'finn',amount:240},{id:'jo',amount:75},
],price,[15,310]).sort((a,b)=>a.amount-b.amount)

export const receiptGame:Example={
  start:{prompt:'A banana duct-taped to a wall at Art Basel',stage:'write',receipt},
  guide:room=>room.phase==='reveal'?'Matching bluffs share the credit. Every player fooled earns each writer 250 points.':
    room.stage==='write'?'Enter a price in thousands. Try 60 to post a $60,000 bluff.':
      room.receipt?.exact?'You earned 500 for naming the exact price. Claim it again for another 500.':'Tap the price you think is real. Your own bluff is off limits.',
  move:(room,m)=>{
    if(m.type!=='answer'||typeof m.value!=='number')return
    if(room.stage==='write'){
      if(!validOffer(m.value))return
      const amounts=ballotFor(m.value).map(line=>line.amount)
      return {patch:{stage:'vote',receipt:{...receipt,amounts,mine:amounts.indexOf(m.value),exact:m.value===price}}}
    }
    const {amounts,mine,exact}=room.receipt!
    const ballot=ballotFor(amounts![mine!])
    const correct=amounts!.indexOf(price)
    if(!ballot[m.value]||(exact?m.value!==mine:m.value===mine))return
    const decoy=ballot.findIndex(line=>!line.authors.includes('maya')&&line.amount!==price)
    const votes=[m.value,amounts![mine!]===35?decoy:mine!,correct,amounts!.indexOf(35)]
    const results=ballot.map((line,i)=>({...line,voters:room.players.filter((_,p)=>votes[p]===i).map(p=>p.id)}))
    return {patch:{phase:'reveal',answer:m.value,receipt:{...room.receipt!,correct,price:price*1000,ballot:results,
      note:'Two buyers each paid this much for editions of Maurizio Cattelan’s artwork in 2019.'}},
      gain:receiptPoints(results,correct,'you')}
  }
}
