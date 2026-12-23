import './number-pad.css'

// Up to seven numbers share a row. More than that split into even rows, so
// the last one never ends up alone.
function columns(count:number){
  if(count<=7)return count
  return Math.ceil(count/(count<=10?2:3))
}

export default function NumberPad({count,picked,disabled,choose}:{
  count:number, picked?:unknown, disabled:boolean, choose:(value:number)=>void
}){
  return <div className="predict-grid" style={{'--columns':columns(count)} as React.CSSProperties}>
    {Array.from({length:count},(_,i)=>
      <button key={i} className={'secondary'+(picked===i?' picked':'')} disabled={disabled} onClick={()=>choose(i)}>{i}</button>)}
  </div>
}
