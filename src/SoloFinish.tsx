import {useEffect,useState} from 'react'
import {Target,Trophy,TrendingUp} from 'lucide-react'
import {games} from './games'
import {soloResult} from './finale'
import type {Room} from './protocol'
import './solo-finish.css'

function summary({game,soloRounds:rounds=[]}:Room){
  if(!rounds.length)return
  if(game==='interval'||game==='atlas'){
    const attempts=rounds.flatMap(r=>r.off===undefined?[]:[r.off])
    if(!attempts.length)return 'No attempts this time'
    const best=Math.min(...attempts)
    return game==='atlas'?'Closest pin · '+best.toLocaleString()+' km away':
      best===0?'Exact timing!':'Closest hold · '+best.toLocaleString()+' ms off'
  }
  const hits=rounds.reduce((n,r)=>n+(r.hits??0),0)
  const total=rounds.reduce((n,r)=>n+(r.total??0),0)
  const labels:Partial<Record<Room['game'],string>>={
    recall:'tiles matched',press:'stamps matched',estimate:'estimates within 25%',timeline:'events placed',
    mix:'instruments identified',intro:'songs identified',circuit:'links made',poll:'pairs in order',
  }
  if(total&&labels[game])return hits+' of '+total+' '+labels[game]
}

export function SoloFinish({room}:{room:Room}){
  const [{score,before,record,save}]=useState(()=>soloResult(room))
  const [saved,persisted]=useState(true)
  useEffect(()=>{if(save)persisted(save())},[save])
  const rows=room.soloRounds??[]
  const metric=summary(room)
  const progress=score>0&&saved&&record
  const message=progress?before?'New personal best · +'+(score-before).toLocaleString():'Personal best saved on this device':
    !before?undefined:before===score?'Personal best matched':'Personal best · '+before.toLocaleString()
  return <section className="solo-finish">
    <span className="kicker">{games[room.game].title} · {rows.length||room.round} {(rows.length||room.round)===1?'round':'rounds'}</span>
    <h1>{score.toLocaleString()} points</h1>
    {message&&<p className={progress?'solo-best new':'solo-best'}>
      {progress&&before?<TrendingUp/>:<Trophy/>}{message}
    </p>}
    {rows.length>0&&<div className="solo-run">
      <ol aria-label="Points by round">
        {rows.map(({score,max},i)=>{
          const label='Round '+(i+1)+' · '+score.toLocaleString()+' of '+max.toLocaleString()+' points'
          return <li key={i} title={label} aria-label={label}>
            <span><i style={{height:100*score/max+'%'}}/></span>
            {i+1}
          </li>
        })}
      </ol>
      {metric&&<p><Target/>{metric}</p>}
    </div>}
  </section>
}
