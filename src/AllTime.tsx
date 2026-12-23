import {useEffect,useState} from 'react'
import {Crown,Ellipsis} from 'lucide-react'
import Avatar from './Avatar'
import {seatCall,type PastNight,type Standing} from './groups'
import {PastNights} from './PastNights'
import type {Room} from './protocol'

export const plural=(n:number,word:string)=>n+' '+word+(n===1?'':'s')

export function Table({standings,me,pick}:{standings:Standing[];me?:string;pick?:(s:Standing)=>void}){
  const most=standings[0]?.wins??0
  return <div className="night-scores">{standings.map(s=>
    <div key={s.id} className={s.id===me?'mine':''}>
      <span className="face"><Avatar index={s.avatar} size={32}/>
        <span className="all-time-name"><span className="name" title={s.name}>{s.name}</span>
          <small>{plural(s.games,'game')} · {plural(s.nights,'night')}</small></span></span>
      {most>0&&s.wins===most&&<Crown aria-label="Most wins"/>}
      <span className="tally"><b>{s.wins}</b> {s.wins===1?'win':'wins'}</span>
      {pick&&<button className="icon" aria-label={'Manage '+s.name} onClick={()=>pick(s)}><Ellipsis/></button>}
    </div>
  )}</div>
}

export function AllTime({room}:{room:Room}){
  const [data,setData]=useState<{standings:Standing[];nights:PastNight[];me?:string}>()
  const [error,setError]=useState('')
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    let active=true
    void seatCall<{standings:Standing[];nights:PastNight[];me?:string}>('standings').then(reply=>{
      if(!active)return
      setError(reply.ok?'':reply.error)
      if(reply.ok)setData(reply)
    })
    return ()=>{active=false}
  },[room.night.played,room.group?.saved,attempt])
  if(error)return <div role="alert"><p>{error}</p><button className="secondary small" onClick={()=>retry(n=>n+1)}>Try again</button></div>
  if(!data)return <p role="status">Loading…</p>
  const {standings,nights,me}=data
  if(!standings.length)return <p>Finish a game to start the all-time table.</p>
  return <>
    <p>Everyone who has played with {room.group?.name}, by wins. Team games count as games played.</p>
    <Table standings={standings} me={me}/>
    <PastNights nights={nights}/>
  </>
}
