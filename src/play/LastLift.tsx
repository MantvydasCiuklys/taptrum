import {Check,ChevronUp,ChevronsUp,Lock,ShieldCheck,Users} from 'lucide-react'
import type {CSSProperties} from 'react'
import type {Props} from '../players'
import Avatar from '../Avatar'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import './lift.css'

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
  const packed=reveal?floors.filter(({limit},i)=>limit&&room.players.filter(p=>room.answers?.[p.id]===i).length>limit).map(f=>f.name):[]
  const subtitle=reveal?host?packed.length?packed.join(' and ')+(packed.length===1?' was':' were')+' too crowded. No points there.':'Nobody overcrowded a floor. Everyone scores!':
    !locked?'Pick a floor before the timer runs out.':
    here?.gain?chosen.name+' paid '+here.gain.toLocaleString()+' points.':'Too many riders picked '+chosen.name+'. No points.':
    locked?'Keep a straight face until the doors open.':
    'Go over the limit and everyone on that floor gets zero.'
  return <section className={'lift-game'+(reveal?' lift-open':'')}>
    <header>
      {double&&<span className="lift-bonus">Final ride · Points doubled</span>}
      <h1>{heading}</h1>
      <p>{subtitle}</p>
    </header>
    <div className="lift-stops" style={{'--stops':floors.length} as CSSProperties}>
      {floors.map((floor,i)=>{
        const riders=reveal?room.players.filter(p=>room.answers?.[p.id]===i):[]
        const {name,limit,points}=floor
        const full=limit>0&&riders.length>limit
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
          </span>
          <span className="lift-fare">
            {select&&mine&&<Check/>}
            {reveal&&riders.length?(full?'0':'+'+points.toLocaleString()):points.toLocaleString()}
            <small>{reveal&&riders.length>1?'each':'pts'}</small>
          </span>
          {reveal&&<span className="lift-riders">
            {riders.length?riders.map(p=><span className="lift-rider" key={p.id}>
              <Avatar index={p.avatar} size={22}/>
              <span>{p.id===room.me?'You':p.name}</span>
            </span>):'No riders'}
          </span>}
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
