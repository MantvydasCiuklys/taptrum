import {useEffect,useMemo,useState} from 'react'
import {Check,CheckCircle2,Headphones,Mic2,Music2,SkipForward} from 'lucide-react'
import Avatar from '../Avatar'
import {addressAsYou,type Props} from '../players'
import type {Room} from '../protocol'
import './setlist.css'

type View=Pick<Props,'room'>
const songs=(n:number)=>n+(n===1?' song':' songs')
const voices=(n:number)=>n+(n===1?' voice':' voices')
const name=(room:Room,id:string)=>room.players.find(p=>p.id===id)?.name??'Guest'

function RecordDisc(){
  return <span className="setlist-disc" aria-hidden="true"><span/></span>
}

function Total({room}:View){
  const {total}=room.setlist!
  return <span className="setlist-total" aria-live="polite">
    <Music2 aria-hidden="true"/><span>Room total</span><b>{songs(total)}</b>
  </span>
}

// A claim can expire without another state update. Translate the server
// deadline once per snapshot, then wake only as the displayed second changes.
function useMicSeconds(room:Room){
  const until=room.setlist!.mic?.until
  const deadline=useMemo(()=>until===undefined||room.practice?undefined:
    Date.now()+Math.min(until,room.endAt)-room.serverNow,[until,room.endAt,room.serverNow,room.practice])
  const [,tick]=useState(0)
  useEffect(()=>{
    if(deadline===undefined)return
    let timer:number
    const refresh=()=>{
      window.clearTimeout(timer)
      tick(n=>n+1)
      const left=deadline-Date.now()
      if(left>0)timer=window.setTimeout(refresh,left%1000||1000)
    }
    refresh()
    document.addEventListener('visibilitychange',refresh)
    return ()=>{
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange',refresh)
    }
  },[deadline])
  if(deadline!==undefined)return Math.max(0,Math.ceil((deadline-Date.now())/1000))
}

function Live({room,busy,action}:Props){
  const set=room.setlist!
  const {cues,revision,passed,tracks}=set
  const seconds=useMicSeconds(room)
  const mic=seconds===0?undefined:set.mic
  const host=room.me==='host'
  const mine=mic?.id===room.me
  const lead=room.players.find(player=>player.id===mic?.id)
  const previous=tracks.at(-1)
  const heading=mic?addressAsYou(room,mic.id)?'You have the mic':(lead?.name??'A guest')+' has the mic':
    host?'The mic is open':'Pick a cue'
  const guide=mic?mine?'Name or hum a new song out loud. Someone else can confirm it.':
    host?'Recognize a song that fits? Tap “I know it” on your phone.':
      'If you recognize the song and it fits the cue, add it for everyone.':
    host?'Pick a cue on your phone, then name or hum a song out loud.':
      'Tap to take the mic. Name or hum a new song out loud.'
  const send=(op:'know'|'pass')=>action({type:'song',round:room.round,revision,op})
  return <section className="setlist setlist-live">
    <header>
      <h1 aria-live="polite">{lead&&<Avatar index={lead.avatar} size={42}/>}{heading}</h1>
      <Total room={room}/>
    </header>
    <p className="setlist-guide">{guide}</p>
    <div className="setlist-sleeves" role="group" aria-label="Song cues">
      {cues.map((cue,index)=>{
        const active=mic?.index===index
        const style='setlist-cue'+(active?' live':mic?' waiting':'')
        const inside=<>
          <RecordDisc/>
          <span className="setlist-type">
            <span className="setlist-side">
              {active&&<Mic2 aria-hidden="true"/>}Cue {index?'B':'A'}
              {active&&(seconds===undefined?<span>On mic</span>:
                <span role="timer" aria-label={seconds+' seconds on the mic'}>{seconds}s</span>)}
            </span>
            <strong>{cue}</strong>
          </span>
        </>
        return host?<div className={style} key={index}>{inside}</div>:
          <button key={index} className={style} aria-pressed={active} disabled={busy||!!mic}
            onClick={()=>action({type:'song',round:room.round,revision,op:'take',index})}>{inside}</button>
      })}
    </div>
    <div className="setlist-action">
      {mic&&!host?mine?<div className="setlist-pass">
        <button className="secondary" disabled={busy||passed} onClick={()=>send('pass')}>
          <SkipForward/>{passed?'Pass used':'Pass'}
        </button>
        <p>{passed?room.practice?'Let Maya confirm your song.':'The mic opens again when time runs out.':
          'Change this cue and release the mic. Once per round.'}</p>
      </div>:<button className="primary setlist-know" disabled={busy} onClick={()=>send('know')}>
        <Check/>I know it
      </button>:<p role="status">
        {previous&&!mic?<><CheckCircle2/><span>{name(room,previous.listener)} recognized {addressAsYou(room,previous.lead)?'your':name(room,previous.lead)+'’s'} song.</span></>:
          <><Headphones/><span>{mic?'Use a different song each time.':'You can just listen and confirm songs you know.'}</span></>}
      </p>}
    </div>
  </section>
}

function RoundResult({room}:View){
  const {tracks}=room.setlist!
  return <section className="setlist setlist-recap">
    <header>
      <h1>{songs(tracks.length)} this round</h1>
      <Total room={room}/>
    </header>
    {tracks.length?<div className="setlist-tracks">
      <h2>{tracks.length>4?'Last four matches':'Recognized together'}</h2>
      <ol>{tracks.slice(-4).reverse().map(({cue,lead,listener},i)=>
        <li key={tracks.length-i}>
          <span className="setlist-number">{String(tracks.length-i).padStart(2,'0')}</span>
          <div>
            <strong>{cue}</strong>
            <p>
              <span><Mic2 aria-label="On mic"/>{name(room,lead)}</span>
              <span><Headphones aria-hidden="true"/>Recognized by {addressAsYou(room,listener)?'you':name(room,listener)}</span>
            </p>
          </div>
        </li>
      )}</ol>
    </div>:<div className="setlist-empty">
      <RecordDisc/>
      <p>No songs were confirmed this round.</p>
    </div>}
  </section>
}

export function SetlistResult({room}:View){
  const {total,voices:leads}=room.setlist!
  return <section className="setlist-final">
    <RecordDisc/>
    <span>On Repeat · Room total</span>
    <h1>{songs(total)} together</h1>
    <p><Mic2/>{voices(leads.length)} on the setlist</p>
  </section>
}

export default function Setlist(props:Props){
  if(props.room.phase==='final')return <SetlistResult room={props.room}/>
  if(props.room.phase==='reveal')return <RoundResult room={props.room}/>
  return <Live {...props}/>
}
