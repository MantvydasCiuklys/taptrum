import { Crown, WifiOff } from 'lucide-react'
import {useEffect,useState} from 'react'
import Avatar from './Avatar'
import type { Room, Ack, Action, Player } from './protocol'

export type Props = {room:Room;busy:boolean;action:(value:Action,done?:(result:Ack)=>void)=>void}

export function atCapacity(room:Room){
  return room.players.filter(p=>!p.left).length+(room.waitingCount??0)>=12
}

// For copy only. Both practice panes address the same person, even when
// the big screen is showing the host's public view.
export function addressAsYou(room:Room,id:string){
  return id===room.me||(room.practice===true&&id==='you')
}

export function Face({player,small=false}:{player:Player;small?:boolean}){
  return <span className={'face'+(!player.connected?' away':'')}>
    <Avatar index={player.avatar} size={small?32:42}/>
    <span className="name" title={player.name}>{player.name}</span>
    {!player.connected&&<WifiOff size={16} aria-label="Offline"/>}
  </span>
}

export function finalists(room:Room){
  return room.players.filter(p=>room.finishers?room.finishers.includes(p.id):!p.left)
}

export function ScoreList({room,final=false}:{room:Room;final?:boolean}){
  const leaders=final&&room.tiebreak?.stage==='done'?room.tiebreak.leaders:undefined
  const winner=(p:Player)=>!!leaders?.includes(p.id)
  const ranking=(final?finalists(room):room.players.slice()).sort((a,b)=>b.score-a.score||Number(winner(b))-Number(winner(a)))
  const first=(p:Player)=>leaders?winner(p):p.score===ranking[0].score&&p.score>0
  const pageSize=room.display&&room.tvDistance?4:12
  const pages=Math.ceil(ranking.length/pageSize)
  const [offset,setOffset]=useState(0)
  const page=offset<pages?offset:0
  useEffect(()=>{
    setOffset(0)
    if(pages<2)return
    const timer=window.setInterval(()=>setOffset(n=>(n+1)%pages),4200)
    return ()=>window.clearInterval(timer)
  },[room.round,room.phase,pages])
  const visible=pages>1?ranking.slice(page*pageSize,page*pageSize+pageSize):ranking
  return <div className={'scores'+(final?' final-scores':'')+(pages>1?' score-pages':'')}>{visible.map(p=>
    <div key={p.id} className={p.id===room.me?'mine':''}>
      <span className="rank">{first(p)?<Crown aria-label="Winner"/>:ranking.findIndex(s=>s.score===p.score&&winner(s)===winner(p))+1}</span>
      <Face player={p} small/>
      <span className="player-points">
        {!final&&p.gain>0&&<b className="earned">+{p.gain}</b>}
        <b className="score">{p.score.toLocaleString()}</b>
      </span>
    </div>
  )}{pages>1&&<p className="score-index">Scores · {page+1} / {pages}</p>}</div>
}
