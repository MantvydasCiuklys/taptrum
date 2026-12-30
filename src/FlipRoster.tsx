import {useEffect,useState} from 'react'
import {Minus,Play,Plus} from 'lucide-react'
import {cleanText} from '../shared/input.mjs'
import Avatar from './Avatar'
import GameSettings from './Setup'
import type {Props} from './players'

// Keep names only in this tab, so returning to setup to change a deck
// doesn't also mean typing every player's name again.
function lineup(code:string):string[]{
  try{
    const saved=JSON.parse(sessionStorage.getItem('flip-lineup')||'null')
    if(saved?.code===code&&Array.isArray(saved.names)&&saved.names.length>=2&&saved.names.length<=12&&
        saved.names.every((name:unknown)=>typeof name==='string'))return saved.names
  }catch{ /* Storage is optional. */ }
  return ['','']
}

export default function FlipRoster({room,busy,action}:Props){
  const [names,rename]=useState(()=>lineup(room.code))
  const [count,resize]=useState(names.length)
  const slots=Array.from({length:count},(_,i)=>'Player '+(i+1))
  const sharedNames=slots.map((label,i)=>cleanText(names[i],16)||label)
  const duplicate=new Set(sharedNames.map(n=>n.toLowerCase())).size<count
  const teams=room.teamRelay&&count>=4
  // A guest who scans the code on the TV switches this form off for a while.
  const typed=JSON.stringify({code:room.code,names:slots.map((_,i)=>names[i]||'')})
  useEffect(()=>{
    try{sessionStorage.setItem('flip-lineup',typed)}catch{ /* Play without saving. */ }
  },[typed])
  return <section className="panel flip-roster">
    <div className="flip-size">
      <h2>Players</h2>
      <div>
        <button className="icon" aria-label="Remove a player" disabled={count===2} onClick={()=>resize(count-1)}><Minus/></button>
        <strong aria-live="polite">{count}</strong>
        <button className="icon" aria-label="Add a player" disabled={count===12} onClick={()=>resize(count+1)}><Plus/></button>
      </div>
    </div>
    <p>{teams?'Alternate Coral and Blue when you enter names. '+(count%2?'The first Blue player takes one extra turn.':'Only teammates give clues.'):
      room.teamRelay?'Add at least 4 players for relay. With fewer, you play individually.':'Pass this phone around in order. Names are optional.'}</p>
    <div className="flip-names">{slots.map((label,i)=><label key={label}>
      {teams&&<span className="flip-seat">{i%2?'Blue':'Coral'}</span>}
      <Avatar index={i} size={30}/>
      <input aria-label={label+(teams?(i%2?' · Blue':' · Coral'):'')} value={names[i]||''} maxLength={16} placeholder={label} autoComplete="off"
        onChange={event=>{
          const next=names.slice()
          next[i]=event.target.value
          rename(next)
        }}/>
    </label>)}</div>
    {duplicate&&<p className="form-error" role="alert">Give each player a different name.</p>}
    <div className="game-settings"><GameSettings sharing={count} room={room} action={action} busy={busy}/></div>
    <button className="primary start" disabled={busy||duplicate} onClick={()=>action({type:'start',sharedNames})}><Play fill="currentColor"/>Start game</button>
  </section>
}
