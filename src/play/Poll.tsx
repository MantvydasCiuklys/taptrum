import {startOver} from './startOver'
import {ArrowUpRight, Check, CheckCircle2, RotateCcw, Smartphone} from 'lucide-react'
import type {Props} from '../players'
import type {PollState} from './pollTypes'
import {useDraft} from './useDraft'
import {fillLast,useLastCall} from './useLastCall'
import './poll.css'

const steps = ['Tap the most popular first', 'Now tap second place', 'Tap third place', 'Tap the last choice', 'Tap a choice to remove it']

function Ballot({room,busy,action}:Props){
  const [draft,save]=useDraft(room)
  const submitted=typeof room.answer==='string'?room.answer:''
  const order=submitted||(/^[0-3]{0,4}$/.test(draft)&&new Set(draft).size===draft.length?draft:'')
  const host=room.me==='host'
  const items=room.poll!.items
  const lock=()=>{if(order.length===4&&!submitted&&!busy)action({type:'answer',round:room.round,value:order})}
  useLastCall(room,!!submitted,()=>{
    const full=fillLast(order)
    if(full.length===4&&!submitted&&!busy)action({type:'answer',round:room.round,value:full})
  })
  const indices=submitted?Array.from(submitted,Number):items.map((_,i)=>i)
  return <>
    <p className="bp-guide" role="status">{host?<><Smartphone/>Rank on your phone, most popular first</>:
      submitted?<span className="positive bp-locked"><CheckCircle2/>Order locked in</span>:steps[order.length]}</p>
    <div className="bp-options">
      {indices.map(i=>{
        const key=String(i)
        const rank=order.indexOf(key)+1
        const content=<><b aria-hidden={!submitted}>{host?String.fromCharCode(65+i):rank||''}</b>{items[i]}</>
        return host||submitted?
          <div className="bp-choice" key={key}>{content}</div>:
          <button key={key} className="bp-choice" disabled={busy} aria-pressed={!!rank}
            aria-label={items[i]+(rank?', ranked '+rank+', tap to remove':'')}
            onClick={()=>save(rank?order.replace(key,''):order+key)}>{content}</button>
      })}
    </div>
    {!host&&!submitted&&<div className="bp-controls">
      <button className="secondary" disabled={busy||!order} onClick={e=>{save('');startOver(e)}}><RotateCcw/>Reset</button>
      <button className="primary" disabled={busy||order.length!==4}
        onClick={lock}>
        {order.length===4?<>Lock in order<Check/></>:order.length+' of 4 ranked'}
      </button>
    </div>}
  </>
}

function Results({poll,order,gain}:{poll:PollState;order:string;gain:number}){
  const {percentages,ranks,source,url,note,license}=poll.result!
  const actual=poll.items.map((_,i)=>i).sort((a,b)=>percentages[b]-percentages[a])
  // Start ties in ballot order, so the room preview never hints at the winner.
  const prediction=ranks.map((_,i)=>i).sort((a,b)=>ranks[a]-ranks[b])
  const hasTies=new Set(ranks).size<ranks.length
  return <>
    <div className="bp-sequence">
      {!!prediction.length&&<div className="bp-preview" aria-hidden="true">
        <p className="bp-guide">Room prediction</p>
        {prediction.map(i=><div key={i}><b>{ranks[i]}</b>{poll.items[i]}</div>)}
      </div>}
      <div className="bp-published">
        {order&&<p className="bp-guide" role="status">{gain===600?'Perfect order!':gain/100+' of 6 pairs correct'}</p>}
        <table className="bp-chart">
          <thead><tr>
            <th scope="col">Poll results</th>
            {!!ranks.length&&<th scope="col" title="Room ranking by average position">Room</th>}
            {order&&<th scope="col">You</th>}
          </tr></thead>
          <tbody>{actual.map((i,pos)=>{
            const rank=pos+1
            const guess=order.indexOf(String(i))+1
            return <tr key={i}>
              <th scope="row">
                <div className="bp-stat"><b>{rank}</b><span>{poll.items[i]}</span><strong>{percentages[i]}%</strong></div>
                <div className="bp-track"><div style={{width:percentages[i]+'%'}}/></div>
              </th>
              {!!ranks.length&&<td><b className={ranks[i]===rank?'bp-hit':''}>#{ranks[i]}</b></td>}
              {order&&<td><b className={guess===rank?'bp-hit':''}>{guess}</b></td>}
            </tr>
          })}</tbody>
        </table>
      </div>
    </div>
    <footer className="bp-source">
      {hasTies&&<div>Equal room averages share a rank.</div>}
      {note}
      <div>
        {license&&'Adapted from '}
        <a href={url} target="_blank" rel="noopener noreferrer">{source}<ArrowUpRight/></a>
        {license&&<> · <a href={license} target="_blank" rel="noopener noreferrer">CC BY 4.0</a></>}
      </div>
    </footer>
  </>
}

export default function Poll(props:Props){
  const {room}=props
  if(!room.poll)return null
  return <section className="bp-stage">
    <div className="kicker">{room.category} · {room.poll.period}</div>
    <h1>{room.prompt}</h1>
    {room.poll.result?
      <Results poll={room.poll} order={typeof room.answer==='string'?room.answer:''}
        gain={room.players.find(p=>p.id===room.me)?.gain??0}/>:
      <Ballot {...props}/>}
  </section>
}
