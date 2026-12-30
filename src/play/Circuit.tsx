import {useState} from 'react'
import {ArrowRight, Check, ChevronDown, ChevronRight, Route, Undo2} from 'lucide-react'
import {Face, type Props} from '../players'
import type {Room} from '../protocol'
import {Hint} from './controls'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import {useDisplayPages} from './useDisplayPages'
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
  const [selected,inspect]=useState(host?ranked[0]?.id:room.answer?room.me:ranked[0]?.id)
  const {visible,pages,index}=useDisplayPages(room,ranked,room.tvDistance?4:6)
  const picked=room.display?visible[0]?.id:selected
  const full=ranked.filter(p=>String(room.answers?.[p.id]).length===9).length
  const winner=ranked.find(p=>p.id===picked)
  const route=String(room.answers?.[picked]??'')
  const count=[...route].filter((_,i)=>room.rare?.includes(route.slice(i,i+2))).length
  return <div className="circuit-finish">
    <strong className="kicker">{full===0?'One possible solution':full===1?'One full circuit':full+' full circuits'}
      {pages>1&&' · Page '+(index+1)+' / '+pages}</strong>
    {full===0&&<Path room={room} path={room.example!} example/>}
    {ranked.length>0?<div className="circuit-routes">
      {ranked.length>1&&<div>{visible.map(p=><button key={p.id} onClick={()=>inspect(p.id)} aria-pressed={p.id===picked}>
        <Face player={p} small me={room.me}/>
        <span>{String(room.answers![p.id]).length}/9</span>
        {p.id===picked?<ChevronDown/>:<ChevronRight/>}
      </button>)}</div>}
      {winner&&<div className="circuit-breakdown">
        <h2>{winner.id===room.me?'Your path':winner.name+'’s path'}</h2>
        <Path room={room} path={route}/>
        <p>{route.length-1} {route.length===2?'link':'links'} × 100{count>0?' + '+count+' unique × 50':''}{route.length===9?' + 200 for all nine':''}</p>
        <strong>+{winner.gain.toLocaleString()} pts</strong>
      </div>}
    </div>:<Hint label={room.players.length===1?'Link two words to start scoring.':'Nobody linked two words this time.'}/>}
  </div>
}

export default function Circuit({room,action,busy}:Props){
  const [stored,setDraft]=useDraft(room)
  const draft=/^[0-8]{1,9}$/.test(stored)&&new Set(stored).size===stored.length?stored:''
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
  useLastCall(room,locked||draft.length<2,send)
  if(reveal)return <Summary room={room}/>
  const instruction=locked?'Waiting for the others':finished?'All nine linked!':stuck?'No more links from '+end?.toUpperCase():!path?'Start with any word':'Next word starts with '+end?.toUpperCase()
  return <div className="circuit">
    <div className="circuit-intro">
      <span className="kicker">{host?'Last letter to first letter':stuck&&!locked?'Tap an earlier tile to rewind':path.length+' / 9 words'}</span>
      <h1 aria-live="polite">{host?'Link all nine words':instruction}</h1>
      {host?<p>“Apple” ends in E, so it links to “echo”. {room.players.length===1?'Use all nine words for a bonus.':'Look for links nobody else will make.'}</p>:
        <div className="circuit-trail">{path?<Path room={room} path={path}/>:<p><Route/>Match the last letter to the next first letter.</p>}</div>}
    </div>
    <div className="word-tiles">
      {words.map((word,i)=>{
        const index=path.indexOf(String(i))
        const rewind=index>=0&&index<path.length-1&&stuck
        return <button key={i} className={index>=0?'used':allowed[i]?'available':'waiting-tile'}
          disabled={host||busy||locked||(!allowed[i]&&!rewind)} aria-label={rewind?'Rewind to '+word:word}
          onClick={()=>setDraft(rewind?path.slice(0,index+1):path+i)}>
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
