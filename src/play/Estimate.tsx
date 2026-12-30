import {useDraft} from './useDraft'
import {useDisplayPages} from './useDisplayPages'
import {Face,type Props} from '../players'
import {Hint, Prompt} from './controls'

export default function Estimate({room,busy,action}:Props){
  const [number,setNumber]=useDraft(room)
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const scores = room.players.filter(p=>room.answers?.[p.id]!==undefined)
    .map(p=>({p,n:Number(room.answers![p.id])}))
    .sort((a,b)=>Math.abs(a.n-room.correct!)-Math.abs(b.n-room.correct!))

  const {visible,pages,index}=useDisplayPages(room,scores,room.tvDistance?4:6,4200)
  return <>
    <Prompt title={room.prompt} caption={pages>1?'Closest guesses · '+(index+1)+' / '+pages:'Closest guess wins'}/>
    {reveal?<>
      <div className="answer-number"><strong>{room.correct?.toLocaleString()}</strong> {room.unit}</div>
      <p className="fact">{room.fact}</p>
      <div className="identity-list estimate-guesses" data-paged={pages>1}>
        {visible.map(({p,n})=><div key={p.id} className={p.gain?'winner':''}>
          <Face player={p} small/><b>{n.toLocaleString()}</b><span>{n===room.correct?'Exact':Math.abs(n-room.correct!).toLocaleString()+' off'}</span>
        </div>)}
      </div>
    </>:host?<div className="estimate-placeholder">
      <span>?</span> {room.unit}<Hint label="Enter your best estimate on your phone"/>
    </div>:room.answer!==undefined?
      <div className="answer-number"><strong>{Number(room.answer).toLocaleString()}</strong> {room.unit}<Hint positive label="Guess locked in"/></div>:
      <form className="number-entry" onSubmit={e=>{
        e.preventDefault()
        if(number)action({type:'answer',round:room.round,value:Number(number)})
      }}>
        <label><input value={number} placeholder="0" inputMode="numeric" aria-label="Your estimate" onChange={e=>setNumber(e.target.value.replace(/[^0-9]/g,'').slice(0,6))}/>{room.unit}</label>
        <button className="primary" disabled={!number||busy}>Lock in estimate</button>
      </form>}
  </>
}
