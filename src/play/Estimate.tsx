import {useState} from 'react'
import {useDraft} from './useDraft'
import {useDisplayPages} from './useDisplayPages'
import {useLastCall} from './useLastCall'
import {Face,type Props} from '../players'
import {GuessLine} from './GuessLine'
import {Hint, Prompt} from './controls'

export default function Estimate({room,busy,action}:Props){
  const [number,setNumber]=useDraft(room)
  const [note,warn]=useState('')
  const host=room.me==='host'
  const solo=room.players.length===1
  const reveal=room.phase==='reveal'
  const locked=room.answer!==undefined
  const send=()=>{if(number&&!busy&&!locked)action({type:'answer',round:room.round,value:Number(number)})}
  useLastCall(room,locked,send)
  const scores = room.players.filter(p=>room.answers?.[p.id]!==undefined)
    .map(p=>({p,n:Number(room.answers![p.id])}))
    .sort((a,b)=>Math.abs(a.n-room.correct!)-Math.abs(b.n-room.correct!))
  const own=scores.find(({p})=>p.id===room.me)

  const {visible,pages,index}=useDisplayPages(room,scores,room.tvDistance?4:6,4200)
  return <>
    <Prompt title={room.prompt} caption={solo?'Within 5% for full points':pages>1?'Closest guesses · '+(index+1)+' / '+pages:'Closest guess wins'}/>
    {reveal?<>
      <div className="answer-number"><strong>{room.correct?.toLocaleString()}</strong> {room.unit}</div>
      {own&&<p className="own-guess">You guessed <b>{own.n.toLocaleString()}</b>{own.n===room.correct?'. Exact!':' · '+Math.abs(own.n-room.correct!).toLocaleString()+(own.n>room.correct!?' over':' under')}</p>}
      <p className="fact">{room.fact}</p>
      {host&&<GuessLine scores={scores} answer={room.correct!}/>}
      {solo&&!host?null:<div className="identity-list estimate-guesses" data-paged={pages>1}>
        {visible.map(({p,n})=><div key={p.id} className={p.gain>=1000?'winner':''}>
          <Face player={p} small me={room.me}/><b>{n.toLocaleString()}</b><span>{n===room.correct?'Exact':Math.abs(n-room.correct!).toLocaleString()+' off'}{p.gain>0&&' · +'+p.gain.toLocaleString()}</span>
        </div>)}
      </div>}
    </>:host?<div className="estimate-placeholder">
      <span>?</span> {room.unit}<Hint label="Enter your best estimate on your phone"/>
    </div>:locked?
      <div className="answer-number"><strong>{Number(room.answer).toLocaleString()}</strong> {room.unit}<Hint positive label="Guess locked in"/></div>:
      <form className="number-entry" onSubmit={e=>{
        e.preventDefault()
        send()
      }}>
        <label><input value={number} placeholder="0" inputMode="numeric" aria-label="Your estimate" onChange={e=>{
          const typed=e.target.value,digits=typed.replace(/[^0-9]/g,'')
          warn(/[^0-9\s]/.test(typed)?'Whole numbers only':digits.length>6?'Up to 6 digits':'')
          setNumber(digits.slice(0,6))
        }}/>{room.unit}</label>
        <button className="primary" disabled={!number||busy}>Lock in estimate</button>
        {note&&<p className="number-note" role="status">{note}</p>}
      </form>}
  </>
}
