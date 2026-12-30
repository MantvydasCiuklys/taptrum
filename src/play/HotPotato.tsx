import {useEffect,useState} from 'react'
import {ArrowRight,Flame,TimerReset,X} from 'lucide-react'
import Avatar from '../Avatar'
import type {Props} from '../players'
import type {Room} from '../protocol'
import {play} from '../sound'
import {nudge} from '../haptics'
import './hot-potato.css'

function nameOf(room:Room,id:string){
  return room.players.find(p=>p.id===id)?.name??'Guest'
}

function Holder({room,id,current=false}:{room:Room;id?:string;current?:boolean}){
  const player=room.players.find(p=>p.id===id)
  const mine=id===room.me
  return <div className={'potato-holder'+(current?' current':'')+(mine?' me':'')}>
    {player&&<Avatar index={player.avatar} size={38}/>}
    <div><small>{current?'Holding':'Up next'}</small>
      <b title={player?.name}>{mine?'You':player?.name??'Waiting…'}</b>
    </div>
  </div>
}

function Live({room,action,busy}:Props){
  const {holder,next,buttons,turn,count,misses,last,readyAt=0,run=0}=room.potato!
  const mine=holder===room.me
  const watching=!mine&&room.me!=='host'&&!!next
  // A spectator's pick stays on this phone. The answer comes from the
  // public pass record only after the holder finds the match.
  const [pick,predict]=useState<{holder:string;turn:number;text:string}>()
  const picked=pick?.turn===turn
  const previous=pick?.turn===turn-1&&pick.holder===last?.id
  const called=previous&&pick.text===last?.match
  const [unlocked,setUnlocked]=useState(0)
  const frozen=readyAt>room.serverNow&&unlocked!==readyAt
  useEffect(()=>{
    if(!frozen)return
    const handle=window.setTimeout(()=>setUnlocked(readyAt),readyAt-room.serverNow+10)
    return ()=>window.clearTimeout(handle)
  },[frozen,readyAt,room.serverNow])
  useEffect(()=>{
    if(mine&&turn>1&&!room.practice){play('ready');nudge(27)}
  },[mine,turn,room.practice])
  const practice=next===room.me
    ?(picked?'Pick saved · You’re next!':'Play along · You’re next!')
    :(picked?'Your private pick':'Play along for fun')
  const status=!next?'Waiting for another player to reconnect.':
    frozen?mine?'Miss! Try again in a moment.':nameOf(room,holder)+' missed.':
      mine?'Your turn. Tap to pass!':watching?practice:nameOf(room,holder)+' has the potato.'
  return <div className={'potato-live'+(mine?' active':'')+(frozen?' frozen':'')}>
    <div className="potato-rail">
      <Holder room={room} id={holder} current/>
      <ArrowRight/>
      <Holder room={room} id={next}/>
    </div>
    <div className="potato-cue" role="status" aria-atomic="true">
      <span>{frozen?<TimerReset/>:<Flame/>}{status}</span>
      <h1>{room.prompt}</h1>
    </div>
    <div className="potato-buttons" key={turn}>
      {buttons.map((word,i)=>{
        const miss=misses.includes(i)
        const content=<>{miss&&<X aria-label="Wrong"/>}<span>{word}</span></>
        return mine?<button key={i} className={miss?'missed':''} disabled={busy||miss||frozen||!next}
          onClick={()=>action({type:'answer',round:room.round,value:i},ack=>{
            if(ack.ok){play(ack.correct?'correct':'wrong');nudge(ack.correct?12:[15,38,15])}
          })}>{content}</button>:watching?
          <button key={i} className={'potato-practice'+(miss?' missed':'')} disabled={picked||miss}
            aria-label={'Play along with '+word} aria-pressed={picked&&word===pick.text}
            onClick={()=>predict({turn,holder,text:word})}>{content}</button>:
          <div key={i} className={miss?'missed':''}>{content}</div>
      })}
    </div>
    <div className="potato-feed">
      <span>{last?<>{called?'You called it! ':previous?'It was ':nameOf(room,last.id)+' passed with '}<b>{last.match}</b></>:
        watching?'Only the holder scores':'One clock for everyone'}</span>
      <strong>{run>2?run+' in a row':count+(count===1?' pass':' passes')}</strong>
    </div>
  </div>
}

function Report({room}:{room:Room}){
  const {holder,buttons,correct,passes={},count,bestRun=0}=room.potato!
  const mine=room.me===holder
  const name=nameOf(room,holder)
  const own=passes[room.me]??0
  return <div className="potato-report">
    <span><Flame/>Time’s up · {count} {count===1?'pass':'passes'}</span>
    <h1>{mine?'You got caught!':name+' got caught!'}</h1>
    <div className="potato-last"><span>{room.prompt}</span><strong>{buttons[correct!]}</strong></div>
    {bestRun>1&&<p className="potato-record">Best run · {bestRun} clean passes in a row</p>}
    {room.me!=='host'&&<p>{own?own+(own===1?' pass':' passes')+' · +'+(own*100)+(mine?'':' and +200 for escaping'):
      mine?'Pass it faster next time.':'No passes for you this round.'}</p>}
  </div>
}

export default function HotPotato(props:Props){
  return <section className="hot-potato">
    {props.room.phase==='reveal'?<Report room={props.room}/>:<Live {...props}/>}
  </section>
}
