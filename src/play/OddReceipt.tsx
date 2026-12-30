import {Check,ChevronDown,ExternalLink,ReceiptText,Send,Users} from 'lucide-react'
import {validOffer} from '../../shared/receipt.mjs'
import type {Props} from '../players'
import type {Room} from '../protocol'
import {useDraft} from './useDraft'
import './odd-receipt.css'

const dollars=(amount:number)=>'$'+amount.toLocaleString('en-US')
function money(amount:number,unit:number){
  return dollars(amount)+(unit===1?'':unit===1000?'K':'M')
}
const rounding=(unit:number)=>'USD · Nearest '+(unit===1?'dollar':dollars(unit))

function Offer({room,busy,action}:Props){
  const {unit}=room.receipt!
  const [draft,setDraft]=useDraft(room)
  const amount=Number(draft)
  const valid=validOffer(amount)
  if(room.me==='host')return <div className="receipt-wait">
    <strong>What did it cost?</strong>
    <p>Invent a believable price on your phone. Then find the real one.</p>
    <span>{rounding(unit)}</span>
  </div>
  if(typeof room.answer==='number')return <div className="receipt-wait" role="status">
    <strong><Check/>You sent {dollars(room.answer*unit)}</strong>
    <p>Next, look for the real price among the bluffs.</p>
  </div>
  return <form className="receipt-offer" onSubmit={event=>{
    event.preventDefault()
    if(!busy&&valid)action({type:'answer',round:room.round,value:amount})
  }}>
    <label htmlFor="offer-amount">Invent a believable price</label>
    <div><div className="receipt-entry">
      <span>$</span>
      <input id="offer-amount" type="text" inputMode="numeric" enterKeyHint="send" autoComplete="off"
        placeholder="0" maxLength={4} value={draft} aria-describedby="offer-hint"
        onChange={event=>setDraft(event.currentTarget.value.replace(/\D/g,''))}/>
      {unit>1&&<span>{unit===1000?'thousand':'million'}</span>}
    </div>
    <button className="primary" aria-label="Send price" title="Send price" disabled={!valid||busy}><Send/></button></div>
    <p id="offer-hint" aria-live="polite">{valid?'You’ll submit '+dollars(amount*unit)+' USD':
      draft?'Enter a whole number from 1 to 9,999.':rounding(unit)}</p>
  </form>
}

function Ballot({room,busy,action}:Props){
  const {amounts=[],unit,exact,mine}=room.receipt!
  const locked=room.answer!==undefined
  const host=room.me==='host'
  return <>
    <p className="receipt-instruction" role="status">
      {locked?'Price locked':exact?'You named the real price! Tap it to claim 500 more.':host?'Find the real price on your phone.':'Tap the real price.'}
      <small>{rounding(unit)}</small>
    </p>
    <div className="receipt-prices">{amounts.map((amount,index)=>{
      const own=mine===index
      const picked=room.answer===index
      const price=money(amount,unit)
      if(host)return <span key={index}>{price}</span>
      return <button key={index} aria-label={dollars(amount*unit)+(own?exact?' · Claim bonus':' · Your bluff':'')}
        aria-pressed={picked}
        className={(picked?'picked ':'')+(own?'owned ':'')+(own&&exact?'exact':'')}
        disabled={busy||locked||(own&&!exact)||(!own&&exact)}
        onClick={()=>action({type:'answer',round:room.round,value:index})}>
        {price}
        {(own||picked)&&<small>{picked?<><Check/>Your pick</>:exact?'Claim bonus':'Your bluff'}</small>}
      </button>
    })}</div>
  </>
}

function Report({room}:{room:Room}){
  const {unit,price,correct,note,source,ballot=[],mine,exact}=room.receipt!
  const hit=room.answer===correct
  const voted=typeof room.answer==='number'
  const own=mine===undefined?undefined:ballot[mine]
  const names=(ids:string[])=>ids.map(id=>id===room.me?'You':room.players.find(p=>p.id===id)?.name).join(' · ')
  const real=ballot[correct!]
  const fake=ballot.map((line,i)=>({...line,i})).filter(line=>line.i!==correct)
    .sort((a,b)=>b.voters.length-a.voters.length)
  const bluffs=(lines:typeof fake)=><div className="receipt-bluffs">
    {lines.map(({i,authors,voters,amount})=>
      <div key={i} className={mine===i?'owned':''}>
        <div><b>{money(amount,unit)}</b><span><Users aria-label="Votes"/>{voters.length}</span></div>
        <span>{authors.length?names(authors):'House bluff'}</span>
      </div>)}
  </div>
  const big=room.me==='host'
  const top=fake.filter(({voters})=>voters.length).slice(0,big?4:2)
  const missed=voted&&!hit?ballot[Number(room.answer)]:undefined
  return <>
    <div className="receipt-total">
      <span>Reported price</span>
      <strong>{dollars(price!)}</strong>
      {price!==real.amount*unit&&<span>Rounded to {money(real.amount,unit)} in play</span>}
      <p>{note}</p>
      {source&&!big&&!room.family&&<a href={source} target="_blank" rel="noopener noreferrer">Check the record <ExternalLink/></a>}
    </div>
    {room.me!=='host'&&<div className="receipt-personal">
      <b>{hit?'You found it!':missed?'You picked '+money(missed.amount,unit)+' from '+(missed.authors.length?names(missed.authors):'the house'):'No vote this time'}</b>
      {exact?<span>Exact price bonus · +500</span>:own?<span>{own.voters.length?'You fooled '+names(own.voters):'Nobody fell for your bluff'}</span>:null}
    </div>}
    <div className="receipt-real">{real.voters.length?<><Check/>{names(real.voters)} guessed right</>:'Nobody picked the real price'}</div>
    {!!top.length&&bluffs(top)}
    {top.length<fake.length&&!room.display&&<details className="receipt-others">
      <summary>More prices <ChevronDown/></summary>{bluffs(fake.filter(line=>!top.includes(line)))}
    </details>}
  </>
}

export default function OddReceipt(props:Props){
  const {room}=props
  const {label,year}=room.receipt!
  const reveal=room.phase==='reveal'
  return <section className={'odd-receipt'+(reveal?' receipt-results':'')}>
    <div className="receipt-header">
      <span><ReceiptText/>{label} · {year}</span>
      <h1>{room.prompt}</h1>
    </div>
    {reveal?<Report room={room}/>:room.stage==='write'?<Offer {...props}/>:<Ballot {...props}/>}
  </section>
}
