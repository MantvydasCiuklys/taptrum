import {ArrowRight,Bell,Bike,Bird,Check,CheckCircle2,Cloud,Crown,Fish,Flower2,Gem,KeyRound,Leaf,Moon,Search,Shell,Ship,Star,Sun,Tent,Ticket,TreePine,Users,Waves,Origami,Dog,X} from 'lucide-react'
import {Voters,type Props} from '../players'
import {Hint,useVisibleAction} from './controls'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import './train.css'

const stamps={Moon,Star,Leaf,Bell,Fish,Kite:Origami,Shell,Sun,Fox:Dog,Key:KeyRound,Rose:Flower2,Wave:Waves,
  Bird,Crown,Tent,Tree:TreePine,Bike,Cloud,Ship,Gem}
export default function Train({room,action,busy}:Props){
  const {stops,tickets,clues,extra,suspicion,ruledOut}=room.train!
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const inspect=room.stage==='inspect'
  const names=room.choices!
  const locked=room.answer!==undefined
  const [draft,setDraft]=useDraft(room)
  const choice=!inspect&&!locked&&/^[0-3]$/.test(draft)?Number(draft):undefined
  const selected=reveal?room.correct:locked?Number(room.answer):choice
  const route=selected!==undefined?tickets[selected]:undefined
  const send=(value:number)=>action({type:'answer',round:room.round,stage:room.stage,value})
  const commit=()=>{if(!busy&&choice!==undefined)send(choice)}
  const control=useVisibleAction<HTMLButtonElement>(choice!==undefined)
  useLastCall(room,locked||inspect,commit)
  const votes=Object.values(room.answers??{})
  const correct=votes.filter(v=>v===room.correct).length
  const win=correct>votes.length/2
  const directive=inspect?host?'Read your clues in silence. Inspect a ticket on your phone for a second clue.':
    locked?'Keep your clues private for now.':'Inspect one ticket for a private clue. You’ll vote later.':
    host?'Compare clues out loud. Vote for the one passenger who fits them all.':
    locked?'Vote locked in':'Share clues out loud. Pick a ticket, then lock in your vote.'
  const cluesLabel=host?'Unclaimed evidence':'Your evidence'
  return <section className="train-case">
    {reveal&&<div className={'case-outcome'+(win?' positive':'')}>{win?<CheckCircle2/>:<Search/>}
      {votes.length?(win?'Case solved':'Case missed')+' · '+correct+' of '+votes.length+' correct':'Case missed · No votes'}
    </div>}
    <h1>{reveal?names[room.correct!]:room.prompt}</h1>
    {reveal?<p className="case-directions">{room.fact}</p>:
      <Hint label={directive} positive={!inspect&&locked}/>}
    <div className="route-board">
      <ol className={'line-map'+(route?' route-lit':'')} aria-label="Stops in order">{stops.map((stop,i)=>
        <li key={stop} className={route&&route.from<=i&&i<=route.to?
          i===route.from?'on-route boarded':i===route.to?'on-route exit':'on-route':''}>
          <b>{i+1}</b><span>{stop}</span>
        </li>)}</ol>
      {!reveal&&(clues.length>0||extra)&&<div className="evidence">
        <strong><Ticket/>{cluesLabel}</strong>
        <div>{clues.map((clue,i)=><p key={i}>{clue}</p>)}{extra&&<p>{extra}</p>}</div>
      </div>}
      <div className="ticket-stack">{tickets.map(({from,to,stamp},i)=>{
        const Symbol=stamps[stamp as keyof typeof stamps]??Ticket
        const active=selected===i
        const right=reveal&&room.correct===i
        return <button key={i}
          className={'train-ticket'+(right?' right':reveal?' eliminated':active?' inspected':'')}
          disabled={host||busy||locked||reveal} aria-pressed={host||reveal?undefined:active}
          onClick={()=>inspect?send(i):setDraft(active?'':String(i))}>
          <span className="passenger"><b>{names[i]}</b>
            {reveal?<span className="votes">{right&&<CheckCircle2/>}{votes.filter(v=>v===i).length}<Users/></span>:
            active?(inspect?<Search/>:<Check/>):null}
          </span>
          <span className="route-path"><b>{from+1}</b>{stops[from]}<ArrowRight/><b>{to+1}</b>{stops[to]}</span>
          <span className="route-stamp"><Symbol/>{stamp}</span>
          {reveal&&!right&&ruledOut?.[i]&&<span className="ruled-out"><X/>{ruledOut[i]}</span>}
          <Voters room={room} value={i}/>
        </button>
      })}</div>
      {!host&&!reveal&&!inspect&&!locked&&(choice!==undefined?
        <button type="button" className="primary train-commit" disabled={busy} ref={control} onClick={commit}>
          <Check/>Vote for {names[choice]}
        </button>:
        suspicion!==undefined&&<p className="inspection">You inspected {names[suspicion]}. You can vote for anyone.</p>)}
      {!host&&reveal&&<p className="inspection">{locked?'You voted for '+names[Number(room.answer)]+'.':'You didn’t vote this round.'}</p>}
    </div>
  </section>
}
