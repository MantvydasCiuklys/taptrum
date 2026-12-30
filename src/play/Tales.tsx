import {useId,useState,type ReactNode} from 'react'
import {ArrowRight,CheckCircle2,Lightbulb,LockKeyhole,RefreshCw} from 'lucide-react'
import {Face,Voters,type Props} from '../players'
import './tales.css'

const statements=[0,1,2]
const outline='M24 3 H96 Q116 3 116 23 V75 Q116 95 96 95 H47 L22 111 Q17 114 18 108 L20 95 Q4 93 4 75 V23 Q4 3 24 3Z'

function Bubble(){
  const id=useId()
  return <svg className="tale-bubble" viewBox="0 0 120 118" aria-hidden="true">
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2=".23" y2="1">
        <stop stopColor="var(--bubble-top)"/>
        <stop offset="1" stopColor="var(--bubble-base)"/>
      </linearGradient>
    </defs>
    <path d={outline} transform="translate(0 4)" fill="var(--bubble-shadow)"/>
    <path d={outline} fill={'url(#'+id+')'} stroke="var(--bubble-edge)" strokeWidth="1.3"/>
  </svg>
}

type NumbersProps={
  lie?:number
  pick?:number
  counts?:number[]
  choose?:(i:number)=>void
  busy?:boolean
  voters?:(i:number)=>ReactNode
}

function Numbers({lie,pick,counts,choose,busy,voters}:NumbersProps){
  const editing=!!choose&&lie!==undefined
  return <ol className="tale-numbers" aria-label={editing?'Pick your lie':'Statements'}>
    {statements.map(i=>{
      const selected=pick===i
      const active=editing?i===lie:selected
      const kind=lie===undefined?'':i===lie?'Lie':'Truth'
      const label='Statement '+(i+1)+(kind?', '+kind:'')
      const count=counts?.[i]
      const body=<>
        <Bubble/>
        <b>{i+1}</b>
        {kind&&<span>{kind}</span>}
        {selected&&<small>Your vote</small>}
      </>
      return <li key={i} className={i===lie?'tale-lie':selected?'tale-pick':''}>
        {choose?<button className="tale-card" disabled={busy||pick!==undefined}
          aria-label={label} aria-pressed={active}
          onClick={()=>{if(!active)choose(i)}}>{body}</button>:
          <div className="tale-card">{body}</div>}
        {count!==undefined&&<span className="tale-count">{count} {count===1?'vote':'votes'}</span>}
        {voters?.(i)}
      </li>
    })}
  </ol>
}

function Tell({room,busy,action}:Props){
  const {ideas=[],lie}=room.tale!
  const [idea,cycle]=useState(0)
  const choose=(value:number)=>action({type:'taleLie',round:room.round,value})
  const finish=(value:1|-1)=>action({type:'answer',round:room.round,value})
  return <div className="tale-private">
    <div className="tale-byline"><LockKeyhole/>Your private order</div>
    <h1>Tell two truths and a lie</h1>
    <p>Say three things about yourself out loud. Start each with its number.</p>
    <Numbers lie={lie} choose={choose} busy={busy}/>
    <p>Tap a number to move the lie.</p>
    {!!ideas.length&&<div className="tale-idea">
      <div>
        <span><Lightbulb/>Topic idea</span>
        {ideas.length>1&&<button onClick={()=>cycle(n=>(n+1)%ideas.length)}><RefreshCw/>Another idea</button>}
      </div>
      <strong aria-live="polite">{ideas[idea]}</strong>
    </div>}
    <p>Pick any topic. Share only what feels comfortable.</p>
    <div className="tale-actions">
      <button className="text-button" disabled={busy} onClick={()=>finish(-1)}>Pass turn</button>
      <button className="primary" disabled={busy||lie===undefined} onClick={()=>finish(1)}>Open voting<ArrowRight/></button>
    </div>
  </div>
}

function Reveal({room,lie}:Pick<Props,'room'>&{lie:number}){
  const {speaker}=room.tale!
  const mine=room.me===speaker
  const host=room.me==='host'
  const votes=Object.entries(room.answers??{}).filter(([id])=>id!==speaker)
  const counts=statements.map(i=>votes.filter(([,v])=>v===i).length)
  const total=counts.reduce((sum,n)=>sum+n,0)
  const right=counts[lie]
  const pick=mine||host?undefined:room.answer??room.answers?.[room.me]
  const fooled=total-right
  const recap=!total?'No votes this turn.':mine?
    fooled?'You fooled '+fooled+(fooled===1?' person!':' people!'):'Everyone spotted your lie.':
    right===total?'Everyone spotted the lie!':!right?'Nobody spotted the lie!':
    right+' of '+total+' voters spotted it.'
  return <>
    <h1>Statement {lie+1} was the lie</h1>
    <Numbers lie={lie} pick={typeof pick==='number'?pick:undefined} counts={counts}
      voters={i=><Voters room={room} value={i} except={speaker}/>}/>
    <p className="tale-guide" role="status">
      {pick===lie&&<strong><CheckCircle2/>You got it!</strong>}
      {recap}
    </p>
  </>
}

function Story({room,busy,action}:Props){
  const tale=room.tale
  const speaker=room.players.find(p=>p.id===tale?.speaker)
  const host=room.me==='host'
  const mine=!host&&speaker?.id===room.me
  const reveal=room.phase==='reveal'
  const audience=room.players.find(p=>p.id===room.me)
  const canVote=!host&&!mine&&audience&&audience.eligible!==false
  const pick=canVote&&typeof room.answer==='number'?room.answer:undefined
  const identity=speaker&&<div className="tale-byline">
    <Face player={speaker} small/><span>Storyteller</span>
  </div>
  if(!tale||tale.passed||!speaker&&room.stage==='tell'||reveal&&tale.lie===undefined)return <>
    {identity}
    <h1>Turn passed</h1>
    <p className="tale-guide">No points change hands.</p>
  </>
  if(reveal&&tale.lie!==undefined)return <>{identity}<Reveal room={room} lie={tale.lie}/></>
  if(room.stage==='tell')return mine?<Tell room={room} busy={busy} action={action}/>:
    <div className="tale-listen">
      {identity}
      <h1>Listen for the lie</h1>
      <Numbers/>
      <p className="tale-guide">Two statements are true. After all three, vote for the one that’s made up.</p>
    </div>
  const vote=(value:number)=>action({type:'answer',round:room.round,value})
  return <>
    {identity}
    <h1>{mine?'Voting is open':'Which statement was the lie?'}</h1>
    <Numbers choose={canVote?vote:undefined} busy={busy} pick={pick} lie={mine?tale.lie:undefined}/>
    <p className="tale-guide" role="status">
      {mine?'You earn 500 points for each person you fool.':
        host?'Vote in secret on your phones.':!canVote?'The others are voting.':
        pick===undefined?'Tap a number to lock in your vote.':<strong><CheckCircle2/>Vote locked in</strong>}
    </p>
  </>
}

export default function Tales(props:Props){
  return <section className="tales"><Story {...props}/></section>
}
