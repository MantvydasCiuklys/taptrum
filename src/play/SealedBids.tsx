import {
  Armchair, Bell, Bike, BookOpen, Camera, Cake, Car, Castle, Check, CircleDot,
  Coins, Coffee, Crown, Flower, Gavel, Gem, Glasses, Guitar, HatGlasses, KeyRound,
  Lamp, Lock, Luggage, Map as MapIcon, Medal, Mic, Minus, Phone, Piano, Plane, Plus, Radio,
  Rocket, Shell, Ship, Skull, Swords, Ticket, Trophy, Watch, Frame, ChessKnight,
  type LucideIcon,
} from 'lucide-react'
import {budget, parseBid} from '../../shared/bids.mjs'
import type {Props} from '../players'
import type {Room} from '../protocol'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import './bids.css'

const icons:Record<string,LucideIcon>={
  crown:Crown,guitar:Guitar,bike:Bike,watch:Watch,ship:Ship,coffee:Coffee,car:Car,
  gem:Gem,hat:HatGlasses,radio:Radio,key:KeyRound,camera:Camera,cake:Cake,ticket:Ticket,
  shell:Shell,plane:Plane,medal:Medal,book:BookOpen,sword:Swords,glasses:Glasses,
  piano:Piano,trophy:Trophy,ring:CircleDot,flower:Flower,lamp:Lamp,castle:Castle,
  sofa:Armchair,chess:ChessKnight,phone:Phone,mic:Mic,rocket:Rocket,fossil:Skull,
  bag:Luggage,frame:Frame,bell:Bell,map:MapIcon,
}
type Sale=NonNullable<NonNullable<Room['auction']>['sales']>[number]

function Receipt({room,sale,bid}:{room:Room;sale:Sale;bid:number}){
  const {winners}=sale
  const got=winners.find(w=>w.id===room.me)
  const overflow=winners.length>3
  const shown=overflow?winners.filter(w=>!w.split):winners
  const shared=winners.find(w=>w.split)
  const players=new Map(room.players.map(p=>[p.id,p]))
  const tied=winners.some(w=>w.split)
  return <div className="sale-receipt">
    {room.me!=='host'&&<span className={'sale-profit'+(got?.points?' paid':'')}>
      {got?(got.points?'+'+got.points.toLocaleString()+(got.split?' · Split':''):'No profit'):bid?'Outbid':'No bid'}
      {got?<small>{sale.value} − {bid} bid{sale.value<bid?' · Overpaid':''}</small>:
        !!bid&&<small>{bid} bid · Needed {winners.at(-1)?.bid}</small>}
    </span>}
    {!winners.length?<span className="unsold">No bids</span>:
      <div className="sale-winners">
        {shown.map(({id,bid,points})=><div key={id} className={room.me===id?'my-sale':''}>
          <b>{players.get(id)?.name}</b><span>bid <Coins/>{bid}</span><strong>+{points.toLocaleString()}</strong>
        </div>)}
        {overflow&&shared?<div>
          <b>{winners.length-shown.length} tied</b><span><Coins/>{shared.bid}</span><strong>+{shared.points.toLocaleString()}</strong>
        </div>:null}
        {overflow?<span>Points each after split</span>:
          tied&&<span>Shared profit</span>}
      </div>}
  </div>
}

export default function SealedBids({room,busy,action}:Props){
  const {items,copies,tip,range,sales}=room.auction!
  const host=room.me==='host'
  const reveal=!!sales
  const locked=room.answer!==undefined
  const placing=!host&&!reveal&&!locked
  const [draft,edit]=useDraft(room)
  const bids=parseBid(locked?room.answer:draft)??[0,0,0]
  const left=budget-bids.reduce((a:number,b:number)=>a+b,0)
  const lock=()=>{if(left===0&&!locked&&!busy)action({type:'answer',round:room.round,value:bids.join(',')})}
  // Time ran out with coins in hand: the bids already placed still count.
  useLastCall(room,locked,()=>{if(left<10&&!locked&&!busy)action({type:'answer',round:room.round,value:bids.join(',')})})
  function adjust(i:number,delta:number){
    const next=[...bids]
    next[i]+=delta
    edit(next.join(','))
  }
  const copiesText=copies===1?'Top bid wins':'Top '+copies+' bids win'
  const cash=range[0]+', '+range[1]+' or '+range[2]
  return <section className={'auction'+(reveal?' sold':'')+(placing?' bidding':'')}>
    <header className="auction-heading">
      {host?<><h1>{reveal?'Going, going, gone!':'What’s it worth?'}</h1>
        <p>{reveal?'Every coin of profit is worth 100 points.':
          'Hidden values are '+cash+' coins. '+copiesText+' per item.'}</p></>:
      reveal?<h1>{locked?'Your auction results':'The bids are in'}</h1>:
      locked?<h1><Check/> Bids locked in</h1>:
      <><h1>Split 10 coins</h1>
        <b role="status"><Coins/>{left} left</b></>}
    </header>
    {!reveal&&!host&&tip&&<p className="auction-tip">
      <Lock/><span><b>{items[tip[0]].name}</b> is worth more than <b>{items[tip[1]].name}</b>.</span>
    </p>}
    <div className="auction-cards">
      {items.map(({name,icon},i)=>{
        const Icon=icons[icon]??Gavel
        const price=sales?.[i]
        return <div key={i} className={'lot lot-'+i}>
          <div className="lot-key"><span className="lot-art"><Icon strokeWidth={1.9}/></span>
            <span className="lot-name">{name}</span>
            {price&&<span className="lot-value"><small>Worth</small><Coins/>{price.value}</span>}
          </div>
          {price?<Receipt room={room} sale={price} bid={bids[i]}/>:!host&&
            <div className="lot-counter">
              {placing&&<button aria-label={'Subtract a coin from '+name} disabled={busy||!bids[i]}
                onClick={()=>adjust(i,-1)}><Minus/></button>}
              <b role="img" aria-label={name+', '+bids[i]+' coins'}>{locked&&<Coins/>}{bids[i]}</b>
              {placing&&<button aria-label={'Add a coin to '+name} disabled={busy||left===0}
                onClick={()=>adjust(i,1)}><Plus/></button>}
            </div>}
        </div>
      })}
    </div>
    {placing&&<div className="auction-actions">
      <button className="secondary" onClick={()=>edit(left===10?'4,3,3':'')} disabled={busy}>
        {left===10?'Auto split':'Reset'}</button>
      <button className="primary" disabled={busy||left>0} onClick={lock}><Lock/>Lock in bids</button>
    </div>}
    {!reveal&&<p className="auction-note">{host?'Split your coins on your phone. Your profit is the value minus your bid.':
      'Values · '+cash+' coins. '+copiesText+' per item.'}</p>}
    {reveal&&!room.display&&<details className="sale-log">
      <summary>See all bids</summary>
      <table><thead><tr><th>Player</th>{items.map(lot=><th key={lot.name}>{lot.name}</th>)}</tr></thead>
        <tbody>{room.players.map(p=>{
          const offer=parseBid(room.answers?.[p.id])
          return <tr key={p.id}><th scope="row">{p.id===room.me?'You':p.name}</th>
            {items.map((lot,i)=><td key={lot.name}
              className={sales[i].winners.some(w=>w.id===p.id)?'bid-win':''}>{offer?.[i]??'–'}</td>)}</tr>
        })}</tbody>
      </table>
    </details>}
  </section>
}
