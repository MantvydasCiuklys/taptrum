import {useEffect, useRef, useState} from 'react'
import {ArrowRight, Check, ChevronDown, ChevronRight, Route, Undo2} from 'lucide-react'
import {Face, type Props} from '../players'
import type {Room} from '../protocol'
import {remaining} from './round'
import {Hint} from './controls'
import {useDraft} from './useDraft'
import './circuit.css'

function Path({room,path,heading,example=false}:{room:Room;path:string;heading?:string;example?:boolean}){
  return <div className="circuit-path">
    {heading&&<strong>{heading}</strong>}
    {[...path].map((letter,i)=>{
      const rare=!example&&i>0&&room.rare?.includes(path.slice(i-1,i+1))
      const word=room.choices![Number(letter)]
      return <span key={letter} className={rare?'rare-link':''}>
        {i>0&&<ArrowRight aria-label={rare?'Unique link':'Links to'}/>}
        <span>{word}</span>
      </span>
    })}
  </div>
}

function Summary({room}:{room:Room}){
  const host=room.me==='host'
  const ranked=room.players.filter(p=>!!room.answers?.[p.id]).sort((a,b)=>b.gain-a.gain)
  const [picked,inspect]=useState(host?ranked[0]?.id:room.answer?room.me:ranked[0]?.id)
  const full=ranked.filter(p=>String(room.answers?.[p.id]).length===9).length
  const winner=ranked.find(p=>p.id===picked)
  const route=String(room.answers?.[picked]??'')
  const count=[...route].filter((_,i)=>room.rare?.includes(route.slice(i,i+2))).length
  return <div className="circuit-finish">
    <strong className="kicker">{full===0?'One possible solution':full===1?'One full circuit':full+' full circuits'}</strong>
    {full===0&&<Path room={room} path={room.example!} example/>}
    {ranked.length>0?<div className="circuit-routes">
      <div>{ranked.map(p=><button key={p.id} onClick={()=>inspect(p.id)} aria-pressed={p.id===picked}>
        <Face player={p} small me={room.me}/>
        <span>{String(room.answers![p.id]).length}/9</span>
        {p.id===picked?<ChevronDown/>:<ChevronRight/>}
      </button>)}</div>
      {winner&&<div className="circuit-breakdown">
        <h2>{winner.id===room.me?'Your path':winner.name+'’s path'}</h2>
        <Path room={room} path={route}/>
        <p>{route.length-1} {route.length===2?'link':'links'} × 100{count>0?' + '+count+' unique × 50':''}{route.length===9?' + 200 for all nine':''}</p>
        <strong>+{winner.gain.toLocaleString()} pts</strong>
      </div>}
    </div>:<Hint label="Nobody linked two words this time."/>}
  </div>
}

export default function Circuit({room,action,busy}:Props){
  const [stored,setDraft]=useDraft(room)
  const draft=/^[0-8]{1,9}$/.test(stored)?stored:''
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const locked=room.answer!==undefined
  const words=room.choices!
  const path=locked?String(room.answer):draft
  const end=path&&words[Number(path.at(-1))].at(-1)
  const allowed=words.map((word,i)=>!path.includes(String(i))&&(!path||end===word[0]))
  const finished=path.length===words.length
  const stuck=!allowed.some(Boolean)&&!finished
  const send=()=>{
    if(!busy&&!locked&&!reveal&&!host&&draft.length>1)action({type:'answer',value:draft,round:room.round})
  }
  const last=useRef(send)
  last.current=send
  useEffect(()=>{
    if(locked||host||reveal||room.pausedMs||room.practice)return
    const handle=window.setTimeout(()=>last.current(),Math.max(0,remaining(room)-1150))
    return ()=>window.clearTimeout(handle)
  },[room.endAt,locked,host,reveal])
  if(reveal)return <Summary room={room}/>
  const instruction=locked?'Waiting for the others':finished?'All nine linked!':stuck?'Undo or lock in this path':!path?'Start with any word':'Next word starts with '+end?.toUpperCase()
  return <div className="circuit">
    <div className="circuit-intro">
      <span className="kicker">{host?'Last letter to first letter':path.length+' / 9 words'}</span>
      <h1 aria-live="polite">{host?'Link all nine words':instruction}</h1>
      {host?<p>For example, “apple” ends in E, so you could link it to “echo”. Look for links nobody else will make.</p>:
        <div className="circuit-trail">{path?<Path room={room} path={path}/>:<p><Route/>Match the last letter to the next first letter.</p>}</div>}
    </div>
    <div className="word-tiles">
      {words.map((word,i)=>{
        const index=path.indexOf(String(i))
        return <button key={i} className={index>=0?'used':allowed[i]?'available':'waiting-tile'}
          disabled={host||busy||locked||!allowed[i]} aria-label={word} onClick={()=>setDraft(path+i)}>
          {index>=0&&<i>{index+1}</i>}
          <span><b>{word[0]}</b>{word.slice(1,-1)}<b>{word.at(-1)}</b></span>
        </button>
      })}
    </div>
    {!host&&(locked?<Hint positive label="Path locked in"/>:<div className="circuit-buttons">
      <button className="secondary" disabled={!path.length||busy} onClick={()=>setDraft(path.slice(0,-1))}><Undo2/>Undo</button>
      <button className="primary" disabled={path.length<2||busy} onClick={send}>Lock in path<Check/></button>
    </div>)}
  </div>
}
