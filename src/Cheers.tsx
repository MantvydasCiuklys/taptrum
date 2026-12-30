import {useEffect,useRef,useState,type CSSProperties} from 'react'
import {createPortal} from 'react-dom'
import {Flame,Heart,Laugh,PartyPopper,Skull,type LucideIcon} from 'lucide-react'
import type {Socket} from 'socket.io-client'
import {cheerGap,cheers} from '../shared/cheers.mjs'
import Avatar from './Avatar'
import {nudge} from './haptics'
import type {Room} from './protocol'
import './cheers.css'

type Kind=typeof cheers[number]
export type Cheer={kind:Kind;id:string}
const looks:Record<Kind,{icon:LucideIcon;label:string;color:string}>={
  laugh:{icon:Laugh,label:'Ha!',color:'#ffd35c'},
  love:{icon:Heart,label:'Love it',color:'#ff8db4'},
  fire:{icon:Flame,label:'On fire',color:'#ff9a5c'},
  cheer:{icon:PartyPopper,label:'Hooray',color:'#d2ff54'},
  ouch:{icon:Skull,label:'Ouch',color:'#b9b6ff'},
}
const supported=import.meta.env.VITE_TRANSPORT!=='cloud'
const open=(room:Room)=>supported&&(room.phase==='reveal'||room.phase==='final')&&!room.pausedMs

export function CheerBar({room,socket}:{room:Room;socket:Socket}){
  const last=useRef(0)
  const [sent,mark]=useState<{kind:Kind;count:number}>()
  // Playing alone, there is nobody to react to.
  if(!open(room)||room.me==='host'||room.players.length<2)return null
  const send=(kind:Kind)=>{
    if(Date.now()-last.current<cheerGap)return
    last.current=Date.now()
    socket.emit('cheer',kind)
    nudge(12)
    mark(now=>({kind,count:(now?.count??0)+1}))
  }
  // A sticky row can cover the only way to challenge a long question.
  const below=room.me===room.remote||!!room.questionReview
  return <div className={'cheer-bar'+(below?' below':'')} role="group" aria-label="React on the big screen">
    {cheers.map(kind=>{
      const {icon:Icon,label,color}=looks[kind]
      return <button key={kind} aria-label={label} title={label} style={{'--cheer':color} as CSSProperties} onClick={()=>send(kind)}>
        <Icon key={sent?.kind===kind?sent.count:0} className={sent?.kind===kind?'sent':undefined}/>
      </button>
    })}
  </div>
}

type Float=Cheer&{key:number;left:number}
// Reactions rise beside the result, so they never cover an answer for long.
export function CheerStage({room,socket}:{room:Room;socket:Socket}){
  const [floats,setFloats]=useState<Float[]>([])
  const next=useRef(0)
  const watching=open(room)&&(room.me==='host'||!!room.phoneMode)
  useEffect(()=>{
    if(!watching)return
    const timers=new Set<number>()
    const show=({kind,id}:Cheer)=>{
      if(document.hidden||!looks[kind])return
      const key=++next.current
      // Stay in the margins of a 1280 px screen.
      const offset=.4+Math.random()*1.6
      const left=key%2?offset:95.2-offset
      setFloats(now=>[...now.slice(-23),{kind,id,key,left}])
      const timer=window.setTimeout(()=>{
        timers.delete(timer)
        setFloats(now=>now.filter(f=>f.key!==key))
      },2600)
      timers.add(timer)
    }
    socket.on('cheer',show)
    return ()=>{
      socket.off('cheer',show)
      timers.forEach(window.clearTimeout)
      setFloats([])
    }
  },[socket,watching])
  if(!floats.length)return null
  return createPortal(<div className="cheer-stage" aria-hidden="true">
    {floats.map(({kind,id,key,left})=>{
      const {icon:Icon,color}=looks[kind]
      const player=room.players.find(p=>p.id===id)
      return <span key={key} style={{left:left+'%','--cheer':color} as CSSProperties}>
        <Icon/>{player&&<Avatar index={player.avatar} size={26}/>}
      </span>
    })}
  </div>,document.body)
}
