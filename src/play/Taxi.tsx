import {useId} from 'react'
import {
  ArrowLeft, ArrowRight, ArrowUp, CarTaxiFront, Check, CloudRain, Cog, Fan, Gauge,
  Lightbulb, MapPin, Megaphone, Music, PanelTop, PlaneTakeoff, Route, SteeringWheel, Thermometer,
  Ticket, Volume2, X,
  Smartphone,
} from 'lucide-react'
import {flightStatus,flightTarget,taxiControls} from '../../shared/taxi.mjs'
import {addressAsYou,type Props} from '../players'
import {nudge} from '../haptics'
import {useDisplayPages} from './useDisplayPages'
import type {Room} from '../protocol'
import type {TaxiState} from './taxiTypes'
import './taxi.css'

const icons=[SteeringWheel,Gauge,CloudRain,Music,Thermometer,Cog,Volume2,Lightbulb,PanelTop,Route,Ticket,Fan]
const directions=[ArrowLeft,ArrowUp,ArrowRight]
const paths=['M330 341 V278 Q330 200 252 200 H236','M330 341 V122','M330 341 V278 Q330 200 408 200 H424']

// The car follows a straight approach and a tangent arc into the chosen
// street. Each SVG keeps independent paint IDs in the dual practice view.
function Junction({taxi}:{taxi:TaxiState}){
  const k=useId()
  const turn=taxi.results?.find(row=>row.control===0)?.answer
  const exit=turn===undefined?'wait':['left','ahead','right'][turn]
  const street=taxi.target===undefined?'':taxi.road[taxi.target]
  return <svg className="cab-map" viewBox="0 0 660 420" role="img"
    aria-label={taxi.road.map((name,i)=>taxiControls[0].buttons[i]+' onto '+name+' Street').join(', ')+(street?'. Route via '+street+' Street':'')}>
    <defs>
      <radialGradient id={k+'road'}><stop stopColor="#454754"/><stop offset="1" stopColor="#292b37"/></radialGradient>
      <linearGradient id={k+'paint'} x2="0.15" y2="1">
        <stop stopColor="#fff59a"/><stop offset=".25" stopColor="#ffdc51"/><stop offset=".7" stopColor="#ffbd2c"/><stop offset="1" stopColor="#e7790c"/>
      </linearGradient>
      <linearGradient id={k+'beam'}><stop stopColor="#fff9cf" stopOpacity=".5"/><stop offset="1" stopColor="#fff9cf" stopOpacity="0"/></linearGradient>
      <g id={k+'tree'}>
        <ellipse rx="23" ry="19" cx="4" cy="8" fill="#121522" opacity=".58"/>
        <circle r="19" fill="#16534c"/>
        <circle r="15" cy="-4" cx="-3" fill="#23796a"/>
        <ellipse rx="9" ry="7" cy="-9" cx="-5" fill="#50a087"/>
      </g>
      <g id={k+'corner'}>
        <rect x="-45" y="-62" width="300" height="187" rx="33" fill="#575c6c" stroke="#828693" strokeWidth="3"/>
        <rect x="-54" y="-70" width="287" height="172" rx="20" fill="#222b39"/>
        <rect x="-45" y="-54" width="205" height="135" rx="10" fill="#101825"/>
        <rect x="-40" y="-54" width="195" height="122" rx="9" fill="#384660" stroke="#657190" strokeWidth="7"/>
        <path d="M7 79H129" stroke="#ffcd78" strokeDasharray="9 11 22 17" strokeWidth="6"/>
        <rect x="30" y="12" width="53" height="32" fill="#202c43" rx="5"/>
        <path d="M38 20H75M38 28H75M38 36H75" stroke="#52617a" strokeWidth="4"/>
        <use href={'#'+k+'tree'} x="190" y="22"/><use href={'#'+k+'tree'} x="206" y="65"/>
        <circle cx="238" cy="109" r="13" fill="#ffc15f33"/><circle cx="238" cy="109" r="5" fill="#ffe59e"/>
      </g>
    </defs>
    <rect width="660" height="420" fill={'url(#'+k+'road)'}/>
    {['','translate(660 0) scale(-1 1)','translate(0 400) scale(1 -1)','translate(660 400) scale(-1 -1)'].map(t=>
      <use key={t} href={'#'+k+'corner'} transform={t}/>)}
    <path d="M330 0V98 M330 305V420 M0 200H224 M436 200H660" stroke="#fdfcf669" strokeWidth="5" strokeDasharray="21 18"/>
    <path d="M270 96H390 M270 304H390 M226 143V257 M434 143V257" stroke="#d4d8e3" strokeWidth="24" strokeDasharray="10 8" opacity=".4"/>
    <path d="M260 327H400" stroke="#f8f8ff66" strokeWidth="3"/>
    {taxi.target!==undefined&&<path d={paths[taxi.target]} stroke="var(--lime)" strokeWidth="8" strokeLinecap="round" fill="none" strokeDasharray="11 16"/>}
    {taxi.road.map((road,i)=>{
      const good=taxi.target===i
      const color=good?'var(--lime)':turn===i?'var(--red)':'#f9f9ff'
      return <g transform={['translate(99 200)','translate(330 37)','translate(561 200)'][i]} key={road} fill={color}>
        <rect x="-84" y="-24" width="168" height="57" rx="15" fill="#09091255"/>
        <rect x="-84" y="-28" width="168" height="56" rx="15" fill="#19222e" stroke={good||turn===i?color:'#94a1ba'} strokeWidth={good?4:2}/>
        <path transform={'translate(-57 0) rotate('+[-90,0,90][i]+')'} d="M0 10V-10M-9 -1L0 -10L9 -1" stroke={color} fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
        <text x="15" y="8" fontSize="24" fontWeight="680" textAnchor="middle">{road} St</text>
      </g>
    })}
    <g className={'cab-car cab-'+exit}>
      <ellipse cx="1" cy="5" rx="30" ry="54" opacity=".35" fill="#0b0c14"/>
      <g transform="rotate(-90)">
        <path d="M43 -13L102 -36V2L43 -9ZM43 13L102 36V-2L43 9Z" fill={'url(#'+k+'beam)'}/>
      </g>
      <path d="M-25 -17V-30M-25 16V31M25 -17V-30M25 16V31" stroke="#0a0a11" strokeWidth="8" strokeLinecap="round"/>
      <rect x="-25" y="-48" width="50" height="96" rx="14" fill={'url(#'+k+'paint)'} stroke="#b8690e" strokeWidth="2"/>
      <rect x="-20" y="-29" width="40" height="61" rx="9" fill="#18202c"/>
      <path d="M-17 -24L-7 -26L8 -14H-1ZM4 -26H9L18 -17V-12Z" fill="#60768e"/>
      <rect x="-16" y="-15" width="32" height="36" rx="6" fill={'url(#'+k+'paint)'}/>
      <rect x="-14" y="-8" width="28" height="14" rx="3" fill="#fff5c9"/>
      <text x="0" y="2.5" fontSize="10" fontWeight="900" fill="#18171b" textAnchor="middle">TAXI</text>
      <path d="M-22 -13V19M22 -13V19" stroke="#ffdf4a" strokeDasharray="5 4" strokeWidth="4"/>
      <path d="M-17 -44H-10M10 -44H17" stroke="#fffeda" strokeWidth="5" strokeLinecap="round"/>
      <path d="M-18 43H-10M10 43H18" stroke="#dc4532" strokeWidth="5" strokeLinecap="round"/>
    </g>
  </svg>
}

function Flight({team}:{team:Room['team']}){
  const {accuracy,onTime}=flightStatus(team)
  return <div className={'cab-flight'+(onTime?' cab-ok':'')}>
    <span><PlaneTakeoff aria-hidden/>{team?.total?<>Flight target {flightTarget}%</>:
      <>Get {flightTarget}% right to catch the flight</>}</span>
    {!!team?.total&&<strong>Team {accuracy}%</strong>}
    {!!team?.total&&<div aria-hidden><i style={{width:accuracy+'%'}}/><b style={{left:flightTarget+'%'}}/></div>}
  </div>
}

function Crew({room}:{room:Room}){
  const taxi=room.taxi!
  const {visible,index,pages}=useDisplayPages(room,taxi.crew,6)
  return <div className="cab-crew">
    {visible.map(({id,control})=>{
      const member=room.players.find(p=>p.id===id)
      const row=taxi.results?.find(r=>r.id===id)
      const Icon=icons[control]
      const done=row?row.answer===row.correct:member?.answered
      return <div key={id} className={done?'cab-ok':row?'cab-error':''}>
        <Icon aria-hidden/>
        <span><b>{id===room.me?'You':member?.name}</b>
          <small>{row?done?taxiControls[control].title+' · '+taxiControls[control].buttons[row.correct]:
            (row.answer===undefined?'No tap':taxiControls[control].buttons[row.answer])+' · Needed '+taxiControls[control].buttons[row.correct]:
            !member?.connected?'Offline':control===0?'Driver':control===1?'Navigator':taxiControls[control].title}</small>
        </span>
        {done?<Check aria-label={row?'Correct':'Ready'}/>:row?<X aria-label="Missed"/>:null}
      </div>
    })}
    {pages>1&&<span className="cab-page">Crew · {index+1} of {pages}</span>}
  </div>
}

function Board({room}:{room:Room}){
  const taxi=room.taxi!
  const results=taxi.results
  const hits=results?.filter(row=>row.answer===row.correct).length
  const perfect=!!results&&hits===results.length&&hits>0
  const caller=(i:number)=>room.players.find(p=>p.connected&&p.id===taxi.crew[i]?.id)
  const call=(i:number)=>{
    const player=caller(i)
    return player&&addressAsYou(room,player.id)?'You call':(player?.name||'Dispatch')+' calls'
  }
  const mine=results?.find(r=>r.id===room.me)
  const controls=mine&&taxiControls[mine.control]
  return <section className="cab-board">
    <div>
      <Junction taxi={taxi}/>
      <Flight team={room.team}/>
    </div>
    <div>
      {results?<div className="cab-report">
        <span className="cab-label">{perfect?'Perfect junction':hits+' of '+results.length+' controls correct'}</span>
        <h1>{taxi.destination} via {taxi.road[taxi.target!]} St</h1>
        {mine&&controls&&<p className={mine.answer===mine.correct?'cab-ok':''}>
          {mine.answer===mine.correct?'You got it!':(mine.answer===undefined?'No input':('You chose '+controls.buttons[mine.answer]))+' · Needed '+controls.buttons[mine.correct]}
        </p>}
      </div>:<>
        <h1>{room.round===room.total?'Which terminal?':'Which way?'}</h1>
        <ol className="cab-leads">
          {caller(0)&&<li><MapPin/>{call(1)} the stop</li>}
          <li><SteeringWheel/>{call(0)} the street</li>
          <li><Smartphone/>Everyone sets their control</li>
        </ol>
      </>}
      <Crew room={room}/>
    </div>
  </section>
}

function Console({room,action,busy}:Props){
  const {job,crew,road}=room.taxi!
  if(!job)return <p className="hint">A new job is coming at the next junction.</p>
  const control=taxiControls[job.control]
  const Icon=icons[job.control]
  const driving=job.control===0
  const navigator=job.control===1
  const name=(index:number)=>room.players.find(p=>p.id===crew[index]?.id)?.name
  const answer=typeof room.answer==='number'?room.answer:undefined
  const selected=answer!==undefined
  const call=driving?job.stop?'Dispatch says “'+job.stop+'”':name(1)+' calls the stop':
    job.street?'Use '+job.street+' Street':navigator?'Tell '+name(0)+' “'+job.stop+'!”':'Listen to '+name(0)
  return <section className="cab-console">
    <div className="cab-label"><Icon/>{driving?'Driver':navigator?'Navigator · Speed':control.title}</div>
    <h1>{call}</h1>
    <p>{driving?selected?'Keep calling the matching street for your team.':'Say the matching street out loud, then steer.':
      job.street?'Dispatch is covering for your driver. Match your setting.':
      'Match your '+control.title.toLowerCase()+' to the street the driver calls.'}</p>
    <div className="cab-chart">
      {road.map((name,i)=>{
        const Direction=directions[i]
        return <div key={name} className={selected&&answer===job.values[i]?'cab-picked':undefined}>
          <span>{driving?<MapPin/>:null}{job.map?job.map[i]:name+' St'}</span>
          <b>{driving?<><Direction/>{name} St</>:control.buttons[job.values[i]]}{!driving&&control.unit?' '+control.unit:''}</b>
        </div>
      })}
    </div>
    <div className="cab-buttons">
      {control.buttons.map((label,i)=>{
        const ButtonIcon=driving?directions[i]:Icon
        return <button key={i} aria-pressed={i===answer} disabled={selected||busy}
          onClick={()=>action({type:'answer',value:i,round:room.round},ack=>{if(ack.ok)nudge(17)})}>
          <ButtonIcon/>{label}
        </button>
      })}
    </div>
    <div role="status" className={'cab-lock'+(selected?' cab-ok':'')}>
      {selected?<><Check/>{driving?road[answer]+' St':control.buttons[answer]} locked in</>:
        driving?<><Megaphone/>Call the street before you tap</>:'One tap locks your choice'}
    </div>
    <Flight team={room.team}/>
  </section>
}

export default function Taxi(props:Props){
  return props.room.me==='host'||props.room.phase==='reveal'?<Board room={props.room}/>:<Console {...props}/>
}

export function TaxiResult({room}:{room:Room}){
  const team=room.team!
  const {accuracy,onTime}=flightStatus(team)
  return <>
    {onTime?<PlaneTakeoff className="trophy"/>:<CarTaxiFront className="trophy cab-late"/>}
    <h1>{onTime?'You made the flight!':'You missed the flight'}</h1>
    <p>Backseat Drivers · {team.perfect} of {room.total} perfect junctions</p>
    <div className="team-totals">
      <div><strong>{team.hits} / {team.total}</strong><span>Correct controls</span></div>
      <div><strong>{accuracy}%</strong><span>Flight target {flightTarget}%</span></div>
    </div>
  </>
}
