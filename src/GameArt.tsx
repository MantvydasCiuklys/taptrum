import {useCallback,useEffect,useState} from 'react'
import {Clock3, Users} from 'lucide-react'
import {games} from './games'
import {minutes} from './filters'
import type {Game} from './protocol'

declare const __MOTION_CLIPS__: string[]
const motion=new Set(__MOTION_CLIPS__)
const posterPath=(id:Game)=>'/games/'+id+'.webp'
const drawn={tile:'(max-width: 700px) 48vw, (max-width: 959px) 24vw, (max-width: 1330px) 19vw, 340px',thumb:'100px'}
function posterSources(id:Game,size?:keyof typeof drawn){
  return {
    sizes:size&&drawn[size],
    srcSet:size&&`/games/256/${id}.webp 256w, /games/720/${id}.webp 720w, /games/${id}.webp 1024w`,
    src:posterPath(id),
  }
}
const pending=new WeakMap<Element,()=>void>()
let observer:IntersectionObserver|undefined

// Native image lazy-loading can prefetch several screens of these tiny
// tiles, including the grid behind a directly linked preview. Share one
// observer across cards. Once painted, keep the image when revisiting it.
export function CatalogArt({id,priority,paused,size}:{id:Game;priority:boolean;paused:boolean;size:keyof typeof drawn}){
  const [visible,reveal]=useState(priority&&!paused)
  const watch=useCallback((image:HTMLImageElement|null)=>{
    if(!image||paused||visible)return
    if(typeof IntersectionObserver==='undefined'){
      reveal(true)
      return
    }
    observer??=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.isIntersecting)pending.get(entry.target)?.()
      }
    },{rootMargin:'210px 80px'})
    pending.set(image,()=>reveal(true))
    observer.observe(image)
    return ()=>{
      observer?.unobserve(image)
      pending.delete(image)
    }
  },[visible,paused])
  return <img ref={watch} alt="" className="game-art" {...(visible?posterSources(id,size):{})}
    draggable={false} style={{backgroundColor:games[id].color}}/>
}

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
  const poster=<img alt="" className="game-art" {...posterSources(id,size)} loading={priority?'eager':'lazy'}
    draggable={false} style={{backgroundColor:games[id].color}}/>
  if(!animated)return poster
  return <div className="animated-art">
    {poster}
    {enabled&&motion.has(id)&&<video key={id} autoPlay muted playsInline aria-hidden="true"
      src={'/motion/'+id+'.webm'} onPlaying={()=>setPlaying(true)} onError={()=>setPlaying(false)}
      onEnded={()=>setPlaying(false)} className={playing?'active':''}/>}
  </div>
}

export function GameMeta({id,players=0,best,short=0}:{id:Game;players?:number;best?:string;short?:number}){
  const game=games[id]
  return <div className="game-meta">
    <span className={short?'needs-more':undefined}><Users/><span>{short?'Needs '+short+' more':<>{game.min}–12<em> players</em></>}</span></span>
    {best&&<><i/><span>Best with {best}</span></>}
    <i/><span><Clock3/>{players&&game.seconds?minutes(id,players)+' min':game.duration}</span>
  </div>
}
