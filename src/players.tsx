import {useEffect,useRef} from 'react'
import { ChevronUp, Crown, WifiOff } from 'lucide-react'
import {useDisplayPages} from './play/useDisplayPages'
import Avatar from './Avatar'
import {TeamMark} from './TeamMark'
import {finale,hidesStandings,podium,standing} from './finale'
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

// Pass `me` in lists of results, so people find their own row on their phone.
export function Face({player,small=false,me}:{player:Player;small?:boolean;me?:string}){
  return <span className={'face'+(!player.connected?' away':'')}>
    <Avatar index={player.avatar} size={small?32:42}/>
    <span className="name" title={player.name}>{player.id===me?'You':player.name}</span>
    {player.team!==undefined&&<TeamMark team={player.team}/>}
    {!player.connected&&<WifiOff size={16} aria-label="Offline"/>}
  </span>
}

// The people behind one choice, shown on its lower edge once votes are open.
export function Voters({room,value,except,label='Picked by'}:{room:Room;value:number|string|((answer:unknown)=>boolean);except?:string;label?:string}){
  const picked=(id:string)=>{
    const answer=room.answers?.[id]
    return answer!==undefined&&(typeof value==='function'?value(answer):answer===value)
  }
  const crowd=room.players.filter(p=>p.id!==except&&picked(p.id))
  if(room.phase!=='reveal'||room.players.length<2||!crowd.length)return null
  return <span className="voters" role="img" aria-label={label+' '+crowd.map(p=>p.name).join(', ')}>
    {crowd.map(p=><Avatar key={p.id} index={p.avatar} size={28}/>)}
  </span>
}

const place=(scores:number[],mine:number)=>scores.filter(n=>n>mine).length

// Start the rows in the order from before this round, then let whoever
// overtook somebody slide past them.
function useOvertakes(ranking:Player[],enabled:boolean){
  const list=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!enabled||matchMedia('(prefers-reduced-motion:reduce)').matches)return
    const before=ranking.map((_,i)=>i).sort((a,b)=>(ranking[b].score-ranking[b].gain)-(ranking[a].score-ranking[a].gain)||a-b)
    if(before.every((from,to)=>from===to))return
    // Wait until the round has been fitted to the screen.
    const frame=requestAnimationFrame(()=>{
      const rows=[...list.current?.children??[]] as HTMLElement[]
      const spots=rows.map(row=>row.getBoundingClientRect())
      before.forEach((now,old)=>{
        if(now===old||!rows[now]||!rows[old])return
        const zoom=spots[now].width/rows[now].offsetWidth
        const start='translate('+(spots[old].left-spots[now].left)/zoom+'px,'+(spots[old].top-spots[now].top)/zoom+'px)'
        rows[now].animate([{transform:start},{transform:start,offset:.45,easing:'cubic-bezier(.5,0,.2,1)'},{transform:'none'}],1500)
      })
    })
    return ()=>cancelAnimationFrame(frame)
    // Only once, when the results appear.
  },[])
  return list
}

export function ScoreList({room,final=false}:{room:Room;final?:boolean}){
  const secret=!final&&hidesStandings(room)
  const resolved=final&&room.tiebreak?.stage==='done'
  const won=(p:Player)=>resolved&&room.tiebreak!.leaders.includes(p.id)
  const ranking=(final?standing(room):room.players.slice()).sort((a,b)=>
    secret?b.gain-a.gain:b.score-a.score||Number(won(b))-Number(won(a)))
  const placeFor=(p:Player)=>ranking.findIndex(s=>s.score===p.score&&won(s)===won(p))+1
  const steps=final&&room.me==='host'&&!resolved?podium(room):undefined
  const {visible,pages,index:page}=useDisplayPages(room,steps?ranking.slice(3):ranking,room.tvDistance?4:12,4200)
  // Climbing only means something once people have points to be overtaken on.
  const past=ranking.map(p=>p.score-p.gain)
  const moving=!final&&!secret&&past.some(n=>n>0)
  const list=useOvertakes(ranking,moving&&room.me==='host'&&pages===1)
  // A crown on every row says nothing, so a room that's level has no places.
  const ranked=!secret&&ranking[0]?.score>0&&(final||ranking.length<2||ranking[ranking.length-1].score<ranking[0].score)
  const {step}=finale(final&&pages===1&&!resolved?ranking.map(p=>p.score):[])
  const climb=(p:Player)=>moving?Math.max(0,place(past,p.score-p.gain)-place(ranking.map(o=>o.score),p.score)):0
  // The shared screen puts the top three on steps, with everyone else below.
  const rows=<div ref={list} className={'scores'+(final?' final-scores':'')+(pages>1?' score-pages':'')}>{visible.map((p,i)=>
    <div key={p.id} className={p.id===room.me?'mine':''} style={step?{animationDelay:.35+step*(visible.length-1-i)+'s'}:undefined}>
      {ranked&&<span className="rank">{placeFor(p)===1?<Crown aria-label="Winner"/>:placeFor(p)}</span>}
      {climb(p)>0&&<span className="climb" aria-label={'Up '+climb(p)}><ChevronUp/>{climb(p)}</span>}
      <Face player={p} small/>
      <span className="player-points">
        {!final&&p.gain>0&&<b className="earned">+{p.gain.toLocaleString()}</b>}
        {!secret&&<b className="score">{p.score.toLocaleString()}</b>}
        {secret&&!p.gain&&<b className="score">+0</b>}
      </span>
    </div>
  )}{pages>1&&<p className="score-index">Scores · {page+1} / {pages}</p>}</div>
  if(!steps)return rows
  return <>
    <ol className="podium">{steps.map(({player,place},i)=>
      <li key={player.id} className={'step-'+place} style={step?{animationDelay:.35+step*(ranking.length-1-i)+'s'}:undefined}>
        {place===1&&<Crown aria-hidden="true"/>}
        <Avatar index={player.avatar} size={place===1?72:58}/>
        <strong>{player.name}</strong>
        <div><b>{place}</b><span>{player.score.toLocaleString()}</span></div>
      </li>)}
    </ol>
    {ranking.length>3&&rows}
  </>
}
