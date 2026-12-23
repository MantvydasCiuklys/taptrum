import {useEffect,useState} from 'react'
import {Clock3, Users} from 'lucide-react'
import {games} from './games'
import {minutes} from './filters'
import type {Game} from './protocol'

declare const __MOTION_CLIPS__: string[]
const motion=new Set(__MOTION_CLIPS__)
// public/games holds each picture at 1024 pixels wide, and at 256 and 720 in
// folders of those names. Say how large it is drawn to load a smaller one.
const drawn={tile:'(max-width: 700px) 52vw, 340px',thumb:'80px'}
type Props={id:Game;size?:keyof typeof drawn;priority?:boolean;animated?:boolean}
export function GameArt({id,size,priority=false,animated=false}:Props) {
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
  const poster=<img alt="" className="game-art" sizes={size&&drawn[size]}
    srcSet={size&&`/games/256/${id}.webp 256w, /games/720/${id}.webp 720w, /games/${id}.webp 1024w`}
    src={'/games/'+id+'.webp'} loading={priority?'eager':'lazy'}
    draggable={false} style={{backgroundColor:games[id].color}}/>
  if(!animated)return poster
  return <div className="animated-art">
    {poster}
    {enabled&&motion.has(id)&&<video key={id} autoPlay muted playsInline aria-hidden="true"
      src={'/motion/'+id+'.webm'} onPlaying={()=>setPlaying(true)} onError={()=>setPlaying(false)}
      onEnded={()=>setPlaying(false)} className={playing?'active':''}/>}
  </div>
}

export function GameMeta({id,players=0,short=0}:{id:Game;players?:number;short?:number}){
  const game=games[id]
  return <div className="game-meta">
    <span className={short?'needs-more':undefined}><Users/><span>{short?'Needs '+short+' more':<>{game.min}–12<em> players</em></>}</span></span><i/><span><Clock3/>{players&&game.seconds?minutes(id,players)+' min':game.duration}</span>
  </div>
}
