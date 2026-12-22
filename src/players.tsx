import { Crown, WifiOff } from 'lucide-react'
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
  const ranking=(final?finalists(room):room.players.slice()).sort((a,b)=>b.score-a.score)
  return <div className={'scores'+(final?' final-scores':'')}>{ranking.map(p=>
    <div key={p.id} className={p.id===room.me?'mine':''}>
      <span className="rank">{p.score===ranking[0].score&&p.score>0?<Crown/>:ranking.findIndex(s=>s.score===p.score)+1}</span>
      <Face player={p} small/>
      <span className="player-points">
        {!final&&p.gain>0&&<b className="earned">+{p.gain.toLocaleString()}</b>}
        <b className="score">{p.score.toLocaleString()}</b>
      </span>
    </div>
  )}</div>
}
