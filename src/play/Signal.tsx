import {
  Moon, Sun, Heart, Star, Pizza, Apple, Cat, Fish, Rocket, Bell, Key, Camera,
  Ghost, Crown, Cloud, Bike, Music, Flame, X, Check, Radio,
  Dog, Bird, Bug, Rabbit, Turtle, Snail, Plane, Train, Car, Truck, Bus, Ship,
  Flower, TreePine, Leaf, Cherry, Grape, Shell, Cake, Egg, Coffee, Milk, Cookie, Banana,
  Gift, Book, Watch, Phone, Clock, Anchor, Map, Flag, Castle, Tent, Drum, Gem, Plus,
} from 'lucide-react'
import {signalColors} from '../../shared/signals.mjs'
import {Face,type Props} from '../players'
import {Hint,Prompt} from './controls'
import {Responses} from './Responses'
import {useDisplayPages} from './useDisplayPages'
import './arcade.css'
import './signal.css'

const symbols={Moon,Sun,Heart,Star,Pizza,Apple,Cat,Fish,Rocket,Bell,Key,Camera,Ghost,Crown,Cloud,Bike,Music,Flame,
  Dog,Bird,Bug,Rabbit,Turtle,Snail,Plane,Train,Car,Truck,Bus,Ship,Flower,Tree:TreePine,Leaf,Cherry,Grape,Shell,
  Cake,Egg,Coffee,Milk,Cookie,Banana,Gift,Book,Watch,Phone,Clock,Anchor,Map,Flag,Castle,Tent,Drum,Gem}

function Symbol({name}:{name:string}){
  const [first,next]=name.split(' + ')
  const [color,icon]=first.split(' ')
  const tint=icon?signalColors[color as keyof typeof signalColors]:undefined
  const Icon=symbols[(icon??first) as keyof typeof symbols]??Radio
  const Second=symbols[next as keyof typeof symbols]
  return <span className="signal-symbol">
    <span className="signal-art" aria-hidden="true" style={{color:tint}}>
      <Icon/>{Second&&<><Plus/><Second/></>}
    </span>
    <span>{name}</span>
  </span>
}

export default function Signal({room,action,busy}:Props){
  const {call,choices,team,backupCall,signalMode='symbol'}=room
  const host=room.me==='host'
  const pair=signalMode==='pair'
  const color=signalMode==='color'
  const results=room.calls??[]
  const ordered=results.slice().sort((a,b)=>Number(b.to===room.me)-Number(a.to===room.me)||Number(a.correct)-Number(b.correct))
  const {visible,index,pages}=useDisplayPages(room,ordered,6)
  if(room.phase==='reveal'){
    const hits=results.filter(c=>c.correct).length
    return <>
      <Prompt title={hits&&hits===results.length?'Perfect round!':!results.length?'No signals this round':hits+' of '+results.length+' delivered'}
        caption={'Team result'+(pages>1?' · '+(index+1)+' / '+pages:'')}/>
      <div className="signal-results">{visible.map(c=>{
        const to=room.players.find(p=>p.id===c.to)!
        return <div key={c.to} className={(c.correct?'':'mixed-up')+(c.to===room.me?' mine':'')}>
          <Face player={to} small me={room.me}/>
          {c.correct?<Symbol name={c.symbol}/>:<p>
            <span>Needed <b>{c.symbol}</b></span>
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
    <Prompt title={pair?'Call out the name and both symbols':color?'Call out the name, color and symbol':'Call out the name and symbol on your phone'}
      caption={pair?'Double signals':color?'Color calls':'Work together'}/>
    <p className="lead">{pair||color?'Listen for your name. Match both words in one tap.':'Listen for your name and tap the symbol you hear.'}</p>
    <Responses room={{...room,players:room.players.filter(p=>p.eligible!==false)}}/>
  </>
  if(!call||!choices)return <Hint label={room.round<room.total?'Listen in. You’ll join the next round.':'Watch the last signals come in.'}/>
  const partner=room.players.find(p=>p.id===call.id)
  const answered=room.answer!==undefined
  const cover=answered&&backupCall
  const recipient=cover?room.players.find(p=>p.id===cover.id):partner
  const needsCall=partner?.connected&&!partner.answered
  return <section className={'signal-phone '+signalMode}>
    <div className="signal-out">
      <span className="kicker">{cover?'Backup call · Say this too':pair?'Say both symbols':color?'Say the color and symbol':'Say this out loud'}</span>
      <h1>{recipient?.name}, tap <Symbol name={cover?cover.symbol:call.symbol}/></h1>
    </div>
    {answered?<div className="signal-sent" role="status">
      <Hint positive label={'You tapped '+choices[Number(room.answer)]}/>
      <p>{needsCall?(cover?'Keep calling '+call.symbol+' for '+partner.name+'.':'Repeat your call until '+partner.name+' taps.'):
        cover?'Their original caller is offline.':partner?.answered?partner.name+' tapped too.':
        partner?.left?'Your partner left. Listen for the next call.':'Your partner can still reconnect.'}</p>
    </div>:<>
      <p className="signal-help">{pair||color?'Listen for your name. Match both words in one tap.':'When you hear your name, tap the symbol you hear.'}</p>
      <div className="signals" role="group" aria-label="Choose the signal you hear">
        {choices.map((name,i)=><button key={i} disabled={busy} aria-label={name}
          onClick={()=>action({type:'answer',round:room.round,value:i})}>
          <Symbol name={name}/>
        </button>)}
      </div>
    </>}
  </section>
}
