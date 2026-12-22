import {useEffect,useState} from 'react'
import {Crown} from 'lucide-react'
import Avatar from './Avatar'
import {seatCall,type Standing} from './groups'
import type {Room} from './protocol'

const plural=(n:number,word:string)=>n+' '+word+(n===1?'':'s')

export function AllTime({room}:{room:Room}){
  const [data,setData]=useState<{standings:Standing[];me?:string}>()
  const [error,setError]=useState('')
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    let active=true
    void seatCall<{standings:Standing[];me?:string}>('standings').then(reply=>{
      if(!active)return
      setError(reply.ok?'':reply.error)
      if(reply.ok)setData(reply)
    })
    return ()=>{active=false}
  },[room.night.played,room.group?.saved,attempt])
  if(error)return <div role="alert"><p>{error}</p><button className="secondary small" onClick={()=>retry(n=>n+1)}>Try again</button></div>
  if(!data)return <p role="status">Loading…</p>
  const {standings,me}=data
  if(!standings.length)return <p>Finish a game to start the all-time table.</p>
  const most=standings[0].wins
  return <>
    <p>Everyone who has played with {room.group?.name}, by wins. Team games count as games played.</p>
    <div className="night-scores">{standings.map(s=><div key={s.id} className={s.id===me?'mine':''}>
      <span className="face"><Avatar index={s.avatar} size={32}/>
        <span className="all-time-name"><span className="name" title={s.name}>{s.name}</span>
          <small>{plural(s.games,'game')} · {plural(s.nights,'night')}</small></span></span>
      {most>0&&s.wins===most&&<Crown aria-label="Most wins"/>}
      <b>{s.wins}</b><span>{s.wins===1?'win':'wins'}</span>
    </div>)}</div>
  </>
}
