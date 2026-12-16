import {useEffect,useState} from 'react'
import {Clock3, Users} from 'lucide-react'
import {games} from './games'
import {minutes} from './filters'
import type {Game} from './protocol'

declare const __MOTION_CLIPS__: string[]
const motion=new Set(__MOTION_CLIPS__)
type Props={id:Game;priority?:boolean;animated?:boolean}
export function GameArt({id,priority=false,animated=false}:Props) {
  const [playing,setPlaying]=useState(false)
  const [enabled,setEnabled]=useState(false)
  useEffect(()=>{
    if(!animated || !motion.has(id))return
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    const network=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection
    const update=()=>setEnabled(!media.matches&&!network?.saveData)
    update()
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[animated,id])
  const poster=<img alt="" className="game-art" src={'/games/'+id+'.webp'} loading={priority?'eager':'lazy'}
    draggable={false} style={{backgroundColor:games[id].color}}/>
  if(!animated)return poster
  return <div className="animated-art">
    {poster}
    {enabled&&motion.has(id)&&<video key={id} autoPlay muted playsInline aria-hidden="true"
      src={'/motion/'+id+'.webm'} onPlaying={()=>setPlaying(true)} onError={()=>setPlaying(false)}
      onEnded={()=>setPlaying(false)} className={playing?'active':''}/>}
  </div>
}

export function GameMeta({id,players=0}:{id:Game;players?:number}){
  const game=games[id]
  return <div className="game-meta">
    <span><Users/><span>{game.min}–12<em> players</em></span></span><i/><span><Clock3/>{players&&game.seconds?minutes(id,players)+' min':game.duration}</span>
  </div>
}
