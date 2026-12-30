import {
  Moon, Sun, Heart, Star, Pizza, Apple, Cat, Fish, Rocket, Bell, Key, Camera,
  Ghost, Crown, Cloud, Bike, Music, Flame, X, Check, Radio,
} from 'lucide-react'
import {Face,type Props} from '../players'
import {Hint,Prompt} from './controls'
import {Responses} from './Responses'
import './arcade.css'

const symbols={Moon,Sun,Heart,Star,Pizza,Apple,Cat,Fish,Rocket,Bell,Key,Camera,Ghost,Crown,Cloud,Bike,Music,Flame}

function Symbol({name}:{name:string}){
  const Icon=symbols[name as keyof typeof symbols]
  return <span className="signal-symbol"><Icon aria-hidden="true"/>{name}</span>
}

export default function Signal({room,action,busy}:Props){
  const {call,choices,team}=room
  const host=room.me==='host'
  if(room.phase==='reveal'){
    const results=room.calls??[]
    const hits=results.filter(c=>c.correct).length
    return <>
      <Prompt title={hits&&hits===results.length?'Perfect round!':hits+' of '+results.length+' delivered'} caption="Team result"/>
      {/* A miss is the story, so say what was called and what was heard. */}
      <div className="signal-results">{results.slice().sort((a,b)=>Number(b.to===room.me)-Number(a.to===room.me)||Number(a.correct)-Number(b.correct)).map(c=>{
        const to=room.players.find(p=>p.id===c.to)!
        const from=room.players.find(p=>p.id===c.from)
        return <div key={c.to} className={(c.correct?'':'mixed-up')+(c.to===room.me?' mine':'')}>
          <Face player={to} small me={room.me}/>
          {c.correct?<Symbol name={c.symbol}/>:<p>
            <span>{from?.id===room.me?'You':from?.name} said <b>{c.symbol}</b></span>
            <span>{c.chosen?<>Tapped <b>{c.chosen}</b></>:'No tap'}</span>
          </p>}
          {c.correct?<Check aria-label="Correct"/>:<X aria-label="Missed"/>}
        </div>
      })}</div>
      {room.round>1&&<p className="fact">{team?.hits} of {team?.total} signals delivered so far</p>}
    </>
  }
  if(host)return <>
    <Radio className="gallery-symbol"/>
    <Prompt title="Call out the name and symbol on your phone" caption="Work together"/>
    <p className="lead">Listen for your name and tap the symbol you hear.</p>
    <Responses room={room}/>
  </>
  if(!call||!choices)return <Hint label="Wait for the next round to join in."/>
  const partner=room.players.find(p=>p.id===call.id)!
  const answered=room.answer!==undefined
  return <>
    <div className="signal-out">
      <span className="kicker">Say this out loud</span>
      <h1>{partner.name}, tap <Symbol name={call.symbol}/></h1>
    </div>
    <p className="signal-help">When you hear your name, tap the symbol you hear.</p>
    <div className="signals">
      {choices.map((name,i)=><button key={i} className={room.answer===i?'picked':''}
        disabled={answered||busy} onClick={()=>action({type:'answer',round:room.round,value:i})}>
        <Symbol name={name}/>
      </button>)}
    </div>
    {answered&&<Hint label="Signal sent" positive/>}
  </>
}
