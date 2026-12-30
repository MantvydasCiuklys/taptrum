import {useLayoutEffect,useRef,useState} from 'react'
import {ArrowRight,ArrowRightLeft, Star, Sun} from 'lucide-react'
import {traceBeacon} from '../../shared/beacon.mjs'
import type {Props} from '../players'
import type {Point,Room} from '../protocol'
import {play} from '../sound'
import {nudge} from '../haptics'
import './beacon.css'

type Puzzle=NonNullable<Room['beacon']>
const letter=(i:number)=>String.fromCharCode(i+65)
const diagonal=(a:number)=>a===1?'rising':a===-1?'falling':'unset'
const point=([x,y]:Point)=>[x*100,y*100].join(',')
function address([x,y]:Point,size:number){
  const row='row '+(y+1),col='column '+(x+1)
  return y<0?'top '+col:y===size?'bottom '+col:x<0?'left '+row:x===size?'right '+row:row+', '+col
}

// No mirrors share an edge. A diagonally adjacent tile can still occupy
// the usual label corner, especially with a full twelve-person board.
function labelOffset([x,y]:Point,board:Puzzle['board']){
  const occupied=[...board.mirrors,board.entry,board.exit]
  for(const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
    if(!occupied.some(([a,b])=>a===x+dx&&b===y+dy))return [dx*54,dy*54]
  }
  return [0,-77]
}

function Chart({puzzle,angles,me,mark}:{puzzle:Puzzle;angles:number[];me:string;mark:boolean}){
  const {board,owners,solution}=puzzle
  const {mirrors,size,entry,exit}=board
  const {points,hits,lit}=traceBeacon(board,angles)
  const path=points.map(point).join(' ')
  const description='Sun at '+address(entry,size)+'. Star at '+address(exit,size)+'. '+
    mirrors.map((cell,i)=>letter(i)+' at '+address(cell,size)+', '+diagonal(angles[i])+(owners[i]===me?', yours':'')).join('. ')+
    '. Beam reaches '+hits.map(letter).join(', ')+(lit?' and the star.':'.')
  const span=(size+2)*100
  return <svg className="beacon-chart" viewBox={[-150,-150,span,span].join(' ')} role="img" aria-label={description}>
    <rect x="-50" y="-50" width={size*100} height={size*100} rx="28" fill="#192933" stroke="#30414f" strokeWidth="2"/>
    {Array.from({length:size*size},(_,i)=>
      <circle key={i} cx={(i%size)*100} cy={Math.floor(i/size)*100} r="4.3" fill="#526371"/>)}
    {mirrors.map((cell,i)=>{
      const mine=owners[i]===me&&!solution
      const changed=mark&&solution&&solution[i]!==puzzle.angles[i]
      const current=!solution&&hits.at(-1)===i
      return <g key={i} transform={'translate('+point(cell)+')'}>
        <rect x="-43" y="-43" width="86" height="86" rx="20"
          fill={mine?'#1c413e':'#101821'} stroke={changed?'#ff9b83':mine?'#75e7d2':'#647787'}
          strokeWidth={changed||mine?6:3} strokeDasharray={changed?'12 6':undefined}/>
        {current&&<rect x="-49" y="-49" width="98" height="98" rx="26" fill="none" stroke="#ffcb64" strokeWidth="4"/>}
        {!angles[i]&&<circle r="13" fill="none" stroke="#8ba1b1" strokeWidth="4" strokeDasharray="9 6"/>}
      </g>
    })}
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <polyline points={path} stroke="#ffc65b" strokeOpacity=".21" strokeWidth="27"/>
      <polyline points={path} stroke="#ffd160" strokeWidth="10"/>
      <polyline className="beacon-ray" points={path} stroke="#fff9cd" strokeWidth="4"/>
    </g>
    {mirrors.map((cell,i)=>{
      const mine=owners[i]===me&&!solution
      const [x,y]=labelOffset(cell,board)
      return <g key={i} transform={'translate('+point(cell)+')'}>
        {angles[i]!==0&&<line x1="-24" y1={angles[i]*24} x2="24" y2={-angles[i]*24} strokeLinecap="round"
          stroke={hits.includes(i)?'#fff5d5':mine?'#73e5d4':'#c6daea'} strokeWidth="12"/>}
        <circle cx={x} cy={y} r="35" fill={mine?'#73e5d4':'#354c60'} stroke="#12202c" strokeWidth="3"/>
        <text x={x} y={y+18} textAnchor="middle" fill={mine?'#0c2927':'#f9fcff'} fontSize="50" fontWeight="760">{letter(i)}</text>
      </g>
    })}
    <g transform={'translate('+point(entry)+')'}>
      <circle r="26" fill="#ffce5f"/><circle r="14" fill="#fff6c2"/>
      {Array.from({length:8},(_,i)=><path key={i} transform={'rotate('+i*45+')'} d="M0 -34V-42" stroke="#ffce5f" strokeLinecap="round" strokeWidth="6"/>)}
    </g>
    <g transform={'translate('+point(exit)+')'}>
      {lit&&<circle r="47" fill="#ffd160" opacity=".23"/>}
      <path d="M0 -39 L12 -13 40 -10 19 10 24 38 0 24 -24 38 -19 10 -40 -10 -12 -13Z"
        fill={lit?'#ffdb68':'#39392e'} stroke={lit?'#ffefb0':'#ffce5f'} strokeWidth="6" strokeLinejoin="round"/>
    </g>
  </svg>
}

function Crew({room}:{room:Room}){
  const {owners,angles}=room.beacon!
  return <ul className="beacon-crew">{room.players.map(p=>{
    const slots=owners.flatMap((id,i)=>id===p.id?[i]:[])
    return slots.length?<li key={p.id}><span title={p.name} className={p.name.length>13?'long':undefined}>{p.name}</span>
      <div>{slots.map(i=><b key={i} className={angles[i]?'aimed':''}>{letter(i)}</b>)}</div>
    </li>:null
  })}</ul>
}

function Controls({room,busy,action,current,from}:Props&{current:number;from:Point}){
  const {angles,owners,board}=room.beacon!
  const slots=owners.flatMap((id,i)=>id===room.me?[i]:[])
  const controls=useRef<HTMLDivElement>(null)
  const assignment=slots.join()
  useLayoutEffect(()=>{
    const panel=controls.current
    const active=panel?.querySelector<HTMLElement>('[aria-current="step"]')
    if(!panel||!active)return
    if(active.offsetTop<panel.scrollTop)panel.scrollTop=active.offsetTop
    else if(active.offsetTop+active.offsetHeight>panel.scrollTop+panel.clientHeight)
      panel.scrollTop=active.offsetTop+active.offsetHeight-panel.clientHeight
  },[current,assignment])
  // Only project the immediate reflection, never the route or next mirror.
  function turn(angle:number){
    const [x,y]=board.mirrors[current]
    const dx=-angle*(y-from[1]),dy=-angle*(x-from[0])
    return dx>0?0:dy>0?1:dx<0?2:3
  }
  return <div className="beacon-controls" ref={controls}>{slots.map(i=>
    <div key={i} role="group" aria-label={'Aim mirror '+letter(i)} aria-current={i===current?'step':undefined}>
      <b>{letter(i)}</b>
      {[1,-1].map(angle=><button key={angle} aria-label={'Mirror '+letter(i)+', '+diagonal(angle)+' diagonal'}
        aria-description={i===current?'Sends the beam '+['right','down','left','up'][turn(angle)]:undefined}
        aria-pressed={angles[i]===angle} disabled={busy} onClick={()=>{
          if(angles[i]===angle)return
          action({type:'aim',slot:i,previous:angles[i],angle,round:room.round},ack=>{if(ack.ok){play('tap');nudge(14)}})
        }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><line x1="4" y1={12+angle*8} x2="20" y2={12-angle*8}
          stroke="currentColor" strokeWidth="3.1" strokeLinecap="round"/></svg>
        {i===current&&<ArrowRight className="beacon-turn" aria-hidden style={{transform:'rotate('+turn(angle)*90+'deg)'}}/>}
      </button>)}
    </div>)}</div>
}

export default function Beacon(props:Props){
  const {room}=props
  const [recall,showOriginal]=useState(false)
  const puzzle=room.beacon!
  const {angles,owners,board,solution,aligned,changes,stars}=puzzle
  const screen=room.me==='host'
  const {hits,stop,points}=traceBeacon(board,angles)
  const next=hits.at(-1)!
  const owner=room.players.find(p=>p.id===owners[next])
  const mine=owner?.id===room.me
  const missed=stop!=='empty'
  const solved=stars!==undefined&&stars>=2
  const turn=mine?(missed?'Turn ':'Aim ')+letter(next):(owner?.name??'Team')+', '+(missed?'turn ':'aim ')+letter(next)
  const title=solution?solved?stars===3?'Perfect route!':'Star lit!':recall?'Your route':'The solution':turn
  const help=solution?
    solved?changes?(changes===1?'1 change':changes+' changes'):'No changes needed':
      aligned+' of '+angles.length+' aligned'+(recall?'':' · Dashed tiles changed'):
    missed?'Beam missed. Try the other angle at '+letter(next)+'.':
      screen?'Aim your mirrors to light the star.':mine?'Arrows show where the beam will go.':'Aim yours now or wait for the glow.'
  return <section className={'beacon-stage'+(solution?' beacon-report':'')}>
    <Chart puzzle={puzzle} me={room.me} angles={solution&&!recall?solution:angles} mark={!!solution&&!recall}/>
    <div className="beacon-panel">
      <div className="beacon-status" role="status">
        <h1 className={title.length>14?'long':undefined}>{title}</h1>
        <p>{help}</p>
      </div>
      {solution?<>
        <div className="beacon-rating" role="img" aria-label={stars+' of 3 stars'}>
          {[1,2,3].map(i=><Star key={i} fill="currentColor" className={i<=stars!?'won':''}/>)}
        </div>
        <p className="beacon-total">Team · {room.team!.hits} of {room.team!.total} stars</p>
        {!solved&&!screen&&<button className="secondary beacon-review" onClick={()=>showOriginal(!recall)}>
          <ArrowRightLeft/>{recall?'Show solution':'See your route'}
        </button>}
      </>:<>
        {screen?<Crew room={room}/>:<Controls {...props} current={next} from={points[hits.length-1]}/>}
        <p className="beacon-tally">{angles.filter(Boolean).length} / {angles.length} set
          <span>·</span>{changes} {changes===1?'change':'changes'}</p>
      </>}
    </div>
  </section>
}

export function BeaconResult({room}:{room:Room}){
  const {hits,total,perfect}=room.team!
  return <section className="beacon-final">
    <Sun/>
    <h1>{hits===total?'A perfect route every time!':hits+' of '+total+' stars'}</h1>
    <p>{perfect} of {room.total} {room.total===1?'route':'routes'} lit without a change</p>
  </section>
}
