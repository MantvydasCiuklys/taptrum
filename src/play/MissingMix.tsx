import {useEffect,useState} from 'react'
import {AudioLines, Check, Drum, Guitar, Headphones, Piano} from 'lucide-react'
import Deck from '../music/Deck'
import {Voters,type Props} from '../players'
import {Hint} from './controls'
import './mix.css'

const band=[
  {icon:Drum,hint:'Kick, snare and hi-hat'},
  {icon:Guitar,hint:'Low, pulsing notes'},
  {icon:Piano,hint:'Chords played together'},
  {icon:AudioLines,hint:'High synth melody'},
]

export default function MissingMix({room,action,busy}:Props){
  const host=room.me==='host'
  const speaker=host||room.hosting
  const reveal=room.phase==='reveal'
  const [unlocked,allow]=useState(()=>room.practice||!room.unlockAt||room.serverNow>=room.unlockAt)
  const locked=room.answer!==undefined
  useEffect(()=>{
    if(reveal||host||unlocked||!room.unlockAt)return
    const handle=window.setTimeout(()=>allow(true),Math.max(0,room.unlockAt-room.serverNow))
    return ()=>window.clearTimeout(handle)
  },[room.unlockAt,reveal,host,unlocked])
  const correct=room.choices![room.correct!]
  const title=reveal?correct+' dropped out':'Which part is missing?'
  const recap=reveal&&!host&&room.players.length===1
  const instruction=locked?'Guess locked in':unlocked?'Pick one instrument':'Choices unlock during the second mix'
  const localPlayer=!host&&!reveal&&(speaker||room.practice)
  return <section className={'missing-mix'+(reveal?' played':'')+(recap?' solo-mix':'')}>
    <div className="mix-intro">
      <span className="kicker" aria-live={localPlayer?'polite':undefined}>{localPlayer?
        locked||unlocked?instruction:'Listen until mix two to unlock':
        speaker||room.practice?reveal?'The missing part':'Listen to both mixes':
        <><Headphones/>{reveal?room.trackTitle:room.phoneMode?'Listen to the host’s phone':'Listen to the big screen'}</>}</span>
      <h1>{title}</h1>
      {(room.practice?!host:speaker)&&room.audio&&<Deck room={room} key={room.phase}/>}
    </div>
    <div>
      {!recap&&<div className="instrument-list">
        {band.map(({icon:Icon,hint},i)=>{
          const picked=room.answer===i
          const votes=Object.values(room.answers??{}).filter(v=>v===i).length
          return <button key={i} className={reveal&&room.correct===i?'missing':picked?'mine':''}
            aria-pressed={host?undefined:picked} disabled={host||!unlocked||busy||locked||reveal}
            onClick={()=>action({type:'answer',value:i,round:room.round})}>
            <Icon/>
            <div>{room.choices![i]}<span>{hint}</span></div>
            {picked&&<Check aria-label="Your pick"/>}
            {reveal&&room.players.length>1&&<b>{votes}</b>}
            <Voters room={room} value={i}/>
          </button>
        })}
      </div>}
      {!host&&!reveal&&!localPlayer&&<Hint positive={locked} label={instruction}/>}
      {reveal&&!host&&<Hint positive={room.answer===room.correct} label={!locked?'No guess this round':room.answer===room.correct?'You heard it!':'You picked '+room.choices![Number(room.answer)]}/>}
    </div>
  </section>
}
