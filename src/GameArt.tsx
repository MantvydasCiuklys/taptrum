import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react'
import {Clock3, Pause, Play, RotateCcw, Users} from 'lucide-react'
import {games} from './games'
import {minutes} from './filters'
import {useStillArt} from './device'
import type {Game} from './protocol'

declare const __MOTION_CLIPS__: string[]
const motion=new Set(__MOTION_CLIPS__)
const posterPath=(id:Game)=>'/games/'+id+'.webp'
const drawn={
  tile:'(max-width: 700px) 48vw, (max-width: 959px) 24vw, (max-width: 1580px) 17.5vw, 282px',
  thumb:'76px',
  preview:'(max-width: 460px) calc(100vw - 60px), 400px',
}
const connection=()=>(globalThis.navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string}})?.connection
const limited=()=>!!connection()?.saveData||['slow-2g','2g','3g'].includes(connection()?.effectiveType??'')
function posterSources(id:Game,size?:keyof typeof drawn){
  // High-density phones can otherwise request a full-size image for a tiny
  // thumbnail. Keep the larger art for someone who opened the preview.
  if(size&&limited())return {src:'/games/'+(size==='preview'?720:256)+'/'+id+'.webp'}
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
    },{rootMargin:limited()?'60px 24px':'170px 64px'})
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
  const poster=<img alt="" className="game-art" {...posterSources(id,size)} loading={priority?'eager':'lazy'}
    draggable={false} style={{backgroundColor:games[id].color}}/>
  return animated?<MotionArt key={id} id={id}>{poster}</MotionArt>:poster
}

type Motion='still'|'loading'|'playing'|'paused'|'ended'|'failed'

function MotionArt({id,children}:{id:Game;children:ReactNode}){
  const video=useRef<HTMLVideoElement>(null)
  const [state,update]=useState<Motion>('still')
  const still=useStillArt()
  const enabled=motion.has(id)&&!still&&!connection()?.saveData&&state!=='failed'
  // A quick shuffle should only fetch stills. A slower connection waits
  // for an explicit request before downloading the animation.
  useEffect(()=>{
    if(!enabled||state!=='still'||limited())return
    const timer=setTimeout(()=>{
      if(!document.hidden&&!limited())update('loading')
    },600)
    return ()=>clearTimeout(timer)
  },[enabled,state])
  function toggle(){
    const player=video.current
    if(!player)update('loading')
    else if(player.paused)void player.play().catch(()=>update('paused'))
    else player.pause()
  }
  const playing=state==='playing'
  const label=playing?'Pause cover animation':state==='ended'?'Replay cover animation':'Play cover animation'
  return <div className="animated-art">
    {children}
    {enabled&&state!=='still'&&<video ref={video} aria-hidden="true" autoPlay muted playsInline
      className={playing||state==='paused'?'active':''} src={'/motion/'+id+'.webm'}
      onPlaying={()=>update('playing')} onPause={e=>{if(!e.currentTarget.ended)update('paused')}}
      onError={()=>update('failed')} onEnded={()=>update('ended')}/>}
    {enabled&&<button type="button" className="motion-button" aria-label={label} title={label}
      aria-busy={state==='loading'} onClick={toggle}>
      {playing?<Pause/>:state==='ended'?<RotateCcw/>:<Play/>}
    </button>}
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
