import type {CSSProperties} from 'react'
import Avatar from '../Avatar'
import type {Player} from '../protocol'

// Every guess on one line around the answer. Distances shrink toward the ends,
// so a wild guess doesn't push all the good ones into a single spot.
export function GuessLine({scores,answer,ends=['Too low','Too high']}:{scores:{p:Player;n:number}[];answer:number;ends?:[string,string]}){
  const widest=Math.max(...scores.map(({n})=>Math.abs(n-answer)))
  if(!widest||scores.length<2)return null
  const lanes:number[]=[]
  const marks=scores.map(({p,n})=>({p,n,x:50+Math.sign(n-answer)*47*Math.sqrt(Math.abs(n-answer)/widest)}))
    .sort((a,b)=>a.x-b.x)
    .map(mark=>{
      // Guesses too close to sit side by side stack upward.
      let lane=lanes.findIndex(end=>mark.x-end>=4.6)
      if(lane<0)lane=lanes.length<3?lanes.length:lanes.indexOf(Math.min(...lanes))
      lanes[lane]=mark.x
      return {...mark,lane}
    })
  return <div className="guess-line" aria-hidden="true" style={{'--lanes':lanes.length} as CSSProperties}>
    <div className="guess-track">
      <i/>
      {marks.map(({p,x,lane})=><span key={p.id} className={p.gain>=1000?'closest':''}
        style={{left:x+'%','--lane':lane} as CSSProperties}><Avatar index={p.avatar} size={30}/></span>)}
    </div>
    <p><span>{ends[0]}</span><span>{ends[1]}</span></p>
  </div>
}
