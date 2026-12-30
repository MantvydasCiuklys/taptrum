import {Check,ChevronUp,ChevronsUp,Lock,ShieldCheck,Users} from 'lucide-react'
import type {CSSProperties} from 'react'
import type {Props} from '../players'
import type {Player,Room} from '../protocol'
import Avatar from '../Avatar'
import {fareBonus} from '../../shared/lift.mjs'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import {useDisplayPages} from './useDisplayPages'
import './lift.css'

function Riders({room,riders}:{room:Room;riders:Player[]}){
  const {visible,index,pages}=useDisplayPages(room,riders,3,3200)
  return <span className="lift-riders">
    {visible.length?visible.map(p=><span className="lift-rider" key={p.id}>
      <Avatar index={p.avatar} size={22}/>
      <span>{p.id===room.me?'You':p.name}</span>
    </span>):'No riders'}
    {pages>1&&<small className="lift-page">Riders · {index+1} / {pages}</small>}
  </span>
}

export default function LastLift({room,action,busy}:Props){
  const {floors,double}=room.lift!
  const [draft,setDraft]=useDraft(room)
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const locked=typeof room.answer==='number'
  const choice=locked?Number(room.answer):draft?Number(draft):-1
  const chosen=floors[choice]
  const lock=()=>{if(chosen&&!locked&&!busy)action({type:'answer',value:choice,round:room.round})}
  useLastCall(room,locked,lock)
  const select=!host&&!reveal&&!locked
  const here=room.players.find(p=>p.id===room.me)
  const roof=floors.length-1
  const heading=reveal?host?'Doors open':!locked?'You missed the lift':
    here?.gain?'You made it!':'Too crowded':locked?'Floor locked in':'Which floor?'
  const boarded=Object.keys(room.answers??{}).length
  const packed=reveal?floors.filter(({limit},i)=>limit&&room.players.filter(p=>room.answers?.[p.id]===i).length>limit).map(f=>f.name):[]
  const subtitle=reveal?host?!boarded?'Nobody picked a floor in time.':
    packed.length?packed.join(' and ')+(packed.length===1?' was':' were')+' too crowded. No points there.':'All riders fit. Everyone on board scores!':
    !locked?'Pick a floor before the timer runs out.':
    here?.gain?chosen.name+' paid '+here.gain.toLocaleString()+' points.':'Too many riders picked '+chosen.name+'. No points.':
    locked?'Bluff about your stop while the others decide.':
    'Over the limit? That floor pays zero.'
  return <section className={'lift-game'+(reveal?' lift-open':'')}>
    <header>
      {double&&<span className="lift-bonus">Final ride · Points doubled</span>}
      <h1>{heading}</h1>
      <p>{subtitle}</p>
    </header>
    <div className="lift-stops" style={{'--stops':floors.length} as CSSProperties}>
      {floors.map((floor,i)=>{
        const riders=reveal?room.players.filter(p=>room.answers?.[p.id]===i):[]
        const {name,limit,points,deal}=floor
        const full=limit>0&&riders.length>limit
        const bonus=reveal?fareBonus(floor,riders.length):0
        const offer=!deal?'':deal.kind==='solo'?'if alone':deal.kind==='crowd'?'for '+deal.count+'+ riders':'for exactly '+deal.count
        const mine=choice===i
        const cls='lift-stop'+(i===roof?' roof':!i?' ground':'')+(full?' crowded':'')+
          (reveal&&!riders.length?' vacant':'')+(mine&&(select||reveal)?' mine':'')
        const label=!limit?'Always safe':limit===1?'Solo only':'Up to '+limit+' riders'
        const capacity=limit?riders.length+' / '+limit:riders.length+(riders.length===1?' rider':' riders')
        const style={'--delay':i*290+'ms'} as CSSProperties
        const content=<>
          <span className="lift-sign" aria-hidden="true">
            {!i?<ShieldCheck/>:i===roof?<ChevronsUp/>:<ChevronUp/>}
            <b>{i===roof?'R':!i?'G':4*i}</b>
          </span>
          <span className="lift-stop-label">
            <strong>{name}</strong>
            <span>{reveal&&riders.length?<>{capacity}{full?' · Crowded':''}</>:<>{limit>0&&<Users/>}{label}</>}</span>
            {deal&&<small className={'lift-offer'+(reveal&&!bonus?' missed':'')}>
              {bonus?'Bonus +'+bonus:'+'+deal.bonus+' '+offer}
            </small>}
          </span>
          <span className="lift-fare">
            {select&&mine&&<Check/>}
            {reveal&&riders.length?(full?'0':'+'+(points+bonus).toLocaleString()):points.toLocaleString()}
            <small>{reveal&&riders.length>1?'each':'pts'}</small>
          </span>
          {reveal&&<Riders room={room} riders={riders}/>}
          {host&&<span className="lift-doors" aria-hidden="true"><i/><i/></span>}
        </>
        return select?
          <button type="button" className={cls} key={i} style={style} aria-pressed={mine}
            disabled={busy} onClick={()=>setDraft(String(i))}>{content}</button>:
          <div className={cls} key={i} style={style}>{content}</div>
      })}
    </div>
    {select&&<button className="primary lift-lock" disabled={!chosen||busy}
      onClick={lock}>
      <Lock/>{chosen?'Lock in '+chosen.name:'Choose a floor'}
    </button>}
    {locked&&!reveal&&<p role="status" className="lift-confirm"><Check/>Your choice is hidden</p>}
  </section>
}
