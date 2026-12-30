import './private-pick.css'

// For a quick private prediction, always cover zero through the number
// of possible answers. Keep the original bounds if anyone drops out.
export type Prediction={low:number;high:number;label:string}
export function ranges(count:number){
  const parts=Math.min(3,count+1)
  return Array.from({length:parts},(_,i)=>{
    const low=Math.floor(i*(count+1)/parts)
    const high=Math.floor((i+1)*(count+1)/parts)-1
    return {low,high,label:low===high?String(low):low+'–'+high}
  })
}
type Props={
  prompt:string
  options:Prediction[]
  pick?:Prediction
  choose:(pick?:Prediction)=>void
}
export function PrivatePick({prompt,options,pick,choose}:Props){
  return <section className="private-pick" aria-label="Optional private prediction">
    <p>Just for fun · {prompt}</p>
    <div role="group" aria-label={prompt}>
      {options.map(option=>{
        const active=option.label===pick?.label
        return <button type="button" key={option.label} aria-pressed={active}
          onClick={()=>choose(active?undefined:option)}>{option.label}</button>
      })}
    </div>
  </section>
}
export function PickResult({pick,actual,children}:{pick:Prediction;actual:number;children:React.ReactNode}){
  const right=actual>=pick.low&&actual<=pick.high
  return <p role="status" className={'private-result'+(right?' right':'')}>
    <b>{right?'You called it!':'You predicted '+pick.label.toLowerCase()+'.'}</b> {children}
  </p>
}
