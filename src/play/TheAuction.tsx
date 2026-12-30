import {Check,Coins,ExternalLink,Gavel,LockKeyhole,PackageOpen} from 'lucide-react'
import {useEffect,useRef} from 'react'
import {availableBids,maxValue,minValue,salePoints} from '../../shared/live-auction.mjs'
import {play} from '../sound'
import type {Room} from '../protocol'
import type {Props} from '../players'
import './live-auction.css'

const nameOf=(room:Room,id:string)=>id===room.me?'You':room.players.find(p=>p.id===id)?.name??'Guest'

function dollars(value:number,unit:number){
  return '$'+Math.round(value*unit).toLocaleString('en-US')
}

// All raises are exact multiples of the step, so the abbreviated bids
// retain their full precision even on a narrow phone.
function bidLabel(value:number,unit?:number){
  if(!unit)return value
  const n=unit*value
  return n>=1e6?'$'+n/1e6+'M':n>0?'$'+n/1e3+'K':'$0'
}

const amount=(n:number,unit?:number)=>unit?String(bidLabel(n,unit)):n+(n===1?' coin':' coins')

// Only use this phone's estimate, never the undisclosed sale price.
function outlook(price:number,[low,high]:number[],unit?:number){
  if(price<low)return 'At least '+amount(low-price,unit)+' in profit if you win.'
  if(price===low)return 'At worst you’ll break even.'
  if(price===high)return 'At best you’ll break even.'
  if(price>high)return 'You’re at least '+amount(price-high,unit)+' over the value.'
  return 'Up to '+amount(high-price,unit)+' profit or '+amount(price-low,unit)+' over.'
}

function Price({room}:{room:Room}){
  const {price,buyer,tip,unit}=room.sale!
  const won=buyer===room.me
  const left=room.players.some(p=>p.id===buyer&&p.left)
  const label=!buyer?'No bids yet':won?'Your bid leads':
    nameOf(room,buyer)+(left?' left · Bid stands':' leads')
  const [low,high]=tip??[minValue,maxValue]
  return <div className="auction-current">
    <strong key={price}>{!unit&&<Coins/>}{bidLabel(price,unit)}</strong>
    <div><b>{label}</b>
      <span>{tip&&<LockKeyhole aria-label="Private estimate"/>}
        {unit?<span>Worth {bidLabel(low,unit)}–{bidLabel(high,unit)}</span>:<>Worth {low}–{high} coins</>}
      </span>
    </div>
  </div>
}

function BidControls({room,busy,action}:Props){
  const {price,buyer,passed,unit,myBid,tip}=room.sale!
  const bids=availableBids(price)
  const out=passed.includes(room.me)
  const leading=buyer===room.me
  const previous=useRef(false)
  useEffect(()=>{
    if(previous.current&&!leading&&!out)play('ready')
    previous.current=leading
  },[leading,out])
  if(out||leading)return <p className="auction-standing" role="status">
    {out?'You’re out. Talk up this lot! If the buyer overpays, you earn 300 pts.':
      <><Check/><span>You’re ahead. {tip?outlook(price,tip,unit):'Watch for a higher bid.'}</span></>}
  </p>
  return <div className="auction-raise">
    <p role="status">{myBid?'Outbid · Your last bid was '+amount(myBid,unit):
      unit?'Earn 100 pts per '+bidLabel(1,unit)+' of profit':'Raise the bid to'}</p>
    <div>{bids.map(bid=>
      <button key={bid} aria-label={'Bid '+(unit?dollars(bid,unit):amount(bid))} disabled={busy}
        onClick={()=>action({type:'answer',value:bid,round:room.round})}>
        <strong>{!unit&&<Coins/>}{bidLabel(bid,unit)}</strong><small>+{bidLabel(bid-price,unit)}</small>
      </button>)}</div>
    <button className="secondary" disabled={busy}
      onClick={()=>action({type:'answer',value:0,round:room.round})}>Drop out of this lot</button>
  </div>
}

function Feed({room}:{room:Room}){
  const {bids,passed,unit}=room.sale!
  const active=room.players.filter(p=>!p.left&&p.connected&&!passed.includes(p.id))
  return <div className="auction-feed">
    <div><span>Latest bids</span><span>{active.length} still in</span></div>
    {bids.length?<ol>{bids.map(({id,price})=>
      <li key={price}><span>{nameOf(room,id)}</span><b>{!unit&&<Coins/>}{bidLabel(price,unit)}</b></li>)}</ol>:
      <p>{unit?'Bid below the real sale price. Your estimate is private.':'Check your private estimate. The highest bidder buys the box.'}</p>}
  </div>
}

function Reveal({room}:{room:Room}){
  const {item,value,buyer,price,unit,source,year,myBid}=room.sale!
  const difference=value!-price
  const you=buyer===room.me
  const name=buyer?nameOf(room,buyer):''
  const profit=difference>0
  const bid=amount(price,unit)
  const score=salePoints(buyer,price,buyer,value!)
  return <>
    <span className="auction-label">{unit?<Gavel/>:<PackageOpen/>}{buyer?name+' paid '+bid:'No bids · Unsold'}</span>
    <h1>{item}</h1>
    <div className="auction-reveal">
      <div><span>{unit?year+' sale price':'Resale value'}</span><strong>{unit?dollars(value!,unit):<><Coins/>{value}</>}</strong></div>
      {buyer&&<div className={profit?'profit':difference===0?'':'loss'}>
        <span>{profit?'Profit':difference===0?'Break-even':'Overpaid'}</span>
        <strong>{unit?dollars(Math.abs(difference),unit):<><Coins/>{Math.abs(difference)}</>}</strong>
      </div>}
    </div>
    <p className="auction-outcome">{!buyer?'Nobody took the risk.':difference===0?'A fair price. No points this time.':
      profit?name+' earned '+score.toLocaleString()+(score===1?' point.':' points.'):
        you?'Every rival earns 300 points.':name+' overpaid! Every rival earns 300 points.'}</p>
    {!you&&myBid!==undefined&&<p className="auction-last">Your last bid · {amount(myBid,unit)}</p>}
    {source&&room.me!=='host'&&!room.family&&<a href={source} target="_blank" rel="noopener noreferrer" className="auction-record">Check the record <ExternalLink/></a>}
  </>
}

export default function TheAuction(props:Props){
  const {room}=props
  const {unit,year}=room.sale!
  return <section className={'live-auction'+(unit?' live-auction-usd':'')}>
    {room.phase==='reveal'?<Reveal room={room}/>:<>
      <span className="auction-label"><Gavel/>{unit?'Real auction · '+year:'Mystery box'}</span>
      <h1>{room.prompt}</h1>
      <div aria-live="polite" aria-atomic="true"><Price room={room}/></div>
      {room.me!=='host'&&<BidControls {...props}/>}
      <Feed room={room}/>
    </>}
  </section>
}
