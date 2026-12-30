import {useId,useState,type ReactNode} from 'react'
import {ArrowRight,CheckCircle2,ChevronDown,Eye,EyeOff,Lightbulb,LockKeyhole,NotebookPen,RefreshCw} from 'lucide-react'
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
  hunch?:number
  mark?:(i:number)=>void
  notes?:string[]
  busy?:boolean
  voters?:(i:number)=>ReactNode
}

function Numbers({lie,pick,counts,choose,busy,voters,hunch,mark,notes}:NumbersProps){
  const editing=!!choose&&lie!==undefined
  const tap=mark??choose
  if(choose&&notes?.some(note=>note.trim()))return <ol className="tale-cues" aria-label="Vote using your private notes">
    {statements.map(i=>{
      const text=notes[i].trim()
      return <li key={i}>
        <button className={hunch===i?'marked':''} disabled={busy} onClick={()=>choose(i)}>
          <b>{i+1}</b><span>{text||'Statement '+(i+1)}</span>
          {hunch===i&&<small>Hunch</small>}
        </button>
      </li>
    })}
  </ol>
  return <ol className="tale-numbers" aria-label={editing?'Pick your lie':mark?'Mark a private hunch':'Statements'}>
    {statements.map(i=>{
      const selected=pick===i
      const marked=hunch===i&&pick===undefined
      const active=editing?i===lie:mark?marked:selected
      const kind=lie===undefined?'':i===lie?'Lie':'Truth'
      const label='Statement '+(i+1)+(kind?', '+kind:'')+(marked?', your hunch':'')
      const count=counts?.[i]
      const body=<>
        <Bubble/>
        <b>{i+1}</b>
        {kind&&<span>{kind}</span>}
        {selected&&<small>Your vote</small>}
        {marked&&<small>Hunch</small>}
      </>
      return <li key={i} className={i===lie?'tale-lie':selected||marked?'tale-pick':''}>
        {tap?<button className="tale-card" disabled={busy||pick!==undefined}
          aria-label={label} aria-pressed={active}
          onClick={()=>{if(mark||!active)tap(i)}}>{body}</button>:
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
  const [hidden,hide]=useState(false)
  const [passing,pass]=useState(false)
  const choose=(value:number)=>action({type:'taleLie',round:room.round,value})
  const finish=(value:1|-1)=>action({type:'answer',round:room.round,value})
  return <div className="tale-private">
    <div className="tale-byline"><LockKeyhole/>Private order
      <button onClick={()=>hide(!hidden)} aria-expanded={!hidden} aria-label={hidden?'Show private order':'Hide private order'}>
        {hidden?<><Eye/>Show</>:<><EyeOff/>Hide</>}
      </button>
    </div>
    <h1>Tell two truths and a lie</h1>
    <p>Say three things about yourself out loud. Start each with its number.</p>
    {hidden?<Numbers/>:<Numbers lie={lie} choose={choose} busy={busy}/>}
    <p>{hidden?'Order hidden. Show it to move the lie.':'Tap a number to move the lie.'}</p>
    {!!ideas.length&&<div className="tale-idea">
      <div>
        <span><Lightbulb/>Idea {idea+1} / {ideas.length}</span>
        {ideas.length>1&&<button onClick={()=>cycle(n=>(n+1)%ideas.length)}><RefreshCw/>Another idea</button>}
      </div>
      <strong aria-live="polite">{ideas[idea]}</strong>
    </div>}
    <p role="status">{passing?'Skip your turn? No one will score.':'Pick any topic. Share only what feels comfortable.'}</p>
    {passing?<div className="tale-actions">
      <button className="text-button" disabled={busy} onClick={()=>finish(-1)}>Pass now</button>
      <button className="secondary" disabled={busy} onClick={()=>pass(false)}>Keep my turn</button>
    </div>:<div className="tale-actions">
      <button className="text-button" disabled={busy} onClick={()=>pass(true)}>Pass turn</button>
      <button className="primary" disabled={busy||lie===undefined} onClick={()=>finish(1)}>Open voting<ArrowRight/></button>
    </div>}
  </div>
}

function Reveal({room,lie,hunch}:Pick<Props,'room'>&{lie:number;hunch?:number}){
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
      {hunch!==undefined&&pick!==undefined&&pick!==hunch&&(hunch===lie?'Your first hunch was right.':pick===lie?'Good switch!':'')}
      {recap}
    </p>
  </>
}

function Story({room,busy,action}:Props){
  // This board stays mounted from tell to vote for the same seat only.
  // Private memory cues never enter an action, storage or the shared room.
  const [hunch,mark]=useState<number>()
  const [notes,setNotes]=useState(['','',''])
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
  if(reveal&&tale.lie!==undefined)return <>{identity}<Reveal room={room} lie={tale.lie} hunch={hunch}/></>
  if(room.stage==='tell')return mine?<Tell room={room} busy={busy} action={action}/>:
    <div className={host?'tale-listen':'tale-listen personal'}>
      {identity}
      <h1>Listen for the lie</h1>
      {host||!audience?<><Numbers/>
        <p className="tale-guide">Two statements are true. After all three, vote for the one that’s made up.</p></>:<>
        <Numbers hunch={hunch} mark={i=>mark(previous=>previous===i?undefined:i)}/>
        <p className="tale-guide">
          {hunch!==undefined&&<strong>Statement {hunch+1}</strong>}
          <span role="status">{hunch===undefined?
            'Tap to mark a private hunch. You’ll vote after all three.':
            'Hunch saved. No vote sent.'}</span>
        </p>
        <details className="tale-notes">
          <summary><NotebookPen/>Private notes<ChevronDown/></summary>
          <p>Only you see these. They disappear after voting.</p>
          {statements.map(i=><label key={i}>
            <span>{i+1}</span>
            <input type="text" value={notes[i]} maxLength={26} autoComplete="off" autoCorrect="off" spellCheck={false}
              placeholder="Memory cue" aria-label={'Private note for statement '+(i+1)}
              onChange={e=>setNotes(notes.map((text,n)=>n===i?e.target.value:text))}/>
          </label>)}
        </details>
      </>}
    </div>
  const vote=(value:number)=>action({type:'answer',round:room.round,value})
  return <>
    {identity}
    <h1>{mine?'Voting is open':'Which statement was the lie?'}</h1>
    <Numbers choose={canVote?vote:undefined} busy={busy} pick={pick}
      hunch={canVote?hunch:undefined} notes={canVote&&pick===undefined?notes:undefined}/>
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
