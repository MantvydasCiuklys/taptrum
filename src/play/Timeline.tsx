import {startOver} from './startOver'
import {useDraft} from './useDraft'
import {fillLast,useLastCall} from './useLastCall'
import { Check, RotateCcw, X } from 'lucide-react'
import {Voters,type Props} from '../players'
import { Prompt, Hint, useVisibleAction } from './controls'

export default function Timeline({room,busy,action}:Props){
  const [draft,setDraft]=useDraft(room)
  const order=[...draft].filter(c=>/[0-3]/.test(c)).map(Number)
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const locked=room.answer!==undefined
  const selection=locked?String(room.answer).split('').map(Number):order
  const controls=useVisibleAction<HTMLDivElement>(!locked&&selection.length===4)
  const lock=()=>{if(order.length===4&&!locked&&!busy)action({type:'answer',round:room.round,value:order.join('')})}
  useLastCall(room,locked,()=>{
    const full=fillLast(order.join(''))
    if(full.length===4&&!locked&&!busy)action({type:'answer',round:room.round,value:full})
  })
  const items=room.choices!.map((text,i)=>({text,i,year:room.years?.[i]}))
  if(reveal)items.sort((a,b)=>a.year!-b.year!)
  // Events from the same year count in either order.
  const right=(answer:string,index:number)=>room.years?.[Number(answer[index])]===items[index].year
  function pick(i:number){
    setDraft((order.includes(i)?order.filter(x=>x!==i):[...order,i]).join(''))
  }
  return <>
    <Prompt title={reveal?'The correct order':host?'Put these in order':'Tap in order'} caption="Earliest to latest"/>
    <div className="sequence">
      {items.map(({text,i,year},index)=>
        <button disabled={host||reveal||locked||busy} className={year!=null?'dated':selection.includes(i)?'ordered':''} onClick={()=>pick(i)} key={i}>
          <b>{year??(selection.includes(i)?selection.indexOf(i)+1:'ABCD'[i])}</b>
          <span>{text}</span>
          {reveal&&!host&&locked&&(right(selection.join(''),index)?<Check aria-label="Correct position"/>:<X aria-label="Wrong position"/>)}
          {host&&<Voters room={room} value={answer=>right(String(answer),index)} label="Placed right by"/>}
        </button>)}
    </div>
    {!host&&!locked&&!reveal&&<div ref={controls} className="sequence-controls">
      <button className="secondary" disabled={!selection.length} onClick={e=>{setDraft('');startOver(e)}}><RotateCcw/>Reset</button>
      <button className="primary" disabled={selection.length!==4||busy} onClick={lock}>{selection.length===4?'Lock in order':selection.length+' of 4 selected'}</button>
    </div>}
    {!reveal&&<Hint label={host?'Tap all four on your phone, earliest first':locked?'Order locked in':'Tap a selected event to undo it'} positive={locked}/>}
  </>
}
