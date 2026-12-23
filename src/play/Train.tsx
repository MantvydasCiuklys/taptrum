import {ArrowRight,Bell,Check,CheckCircle2,Fish,Flower2,KeyRound,Leaf,Moon,Search,Shell,Star,Sun,Ticket,Users,Waves,Origami,Dog} from 'lucide-react'
import {Voters,type Props} from '../players'
import {Hint} from './controls'
import './train.css'

const stamps={Moon,Star,Leaf,Bell,Fish,Kite:Origami,Shell,Sun,Fox:Dog,Key:KeyRound,Rose:Flower2,Wave:Waves}
export default function Train({room,action,busy}:Props){
  const {stops,tickets,clues,extra,suspicion}=room.train!
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const inspect=room.stage==='inspect'
  const names=room.choices!
  const locked=room.answer!==undefined
  const votes=Object.values(room.answers??{})
  const correct=votes.filter(v=>v===room.correct).length
  const win=correct>votes.length/2
  const directive=inspect?host?'Read your clues in silence. Inspect a ticket on your phone for a second clue.':
    locked?'Keep your clues private for now.':'Tap a ticket for another clue. This is a private inspection.':
    host?'Compare clues out loud. Vote for the one passenger who fits them all.':
    locked?'Vote locked in':'Share your clues out loud, then tap your final vote.'
  const cluesLabel=host?'Unclaimed evidence':'Your evidence'
  return <section className="train-case">
    {reveal&&<div className={'case-outcome'+(win?' positive':'')}>{win?<CheckCircle2/>:<Search/>}
      {win?'Case solved':'Case missed'} · {correct} of {votes.length} votes correct
    </div>}
    <h1>{reveal?names[room.correct!]:room.prompt}</h1>
    {reveal?<p className="case-directions">{room.fact}</p>:
      <Hint label={directive} positive={!inspect&&locked}/>}
    <div className="route-board">
      <ol className="line-map" aria-label="Stops in order">{stops.map((stop,i)=>
        <li key={stop}><b>{i+1}</b><span>{stop}</span></li>)}</ol>
      {!reveal&&(clues.length>0||extra)&&<div className="evidence">
        <strong><Ticket/>{cluesLabel}</strong>
        <div>{clues.map((clue,i)=><p key={i}>{clue}</p>)}{extra&&<p>{extra}</p>}</div>
      </div>}
      <div className="ticket-stack">{tickets.map(({from,to,stamp},i)=>{
        const Symbol=stamps[stamp as keyof typeof stamps]??Ticket
        const selected=room.answer===i
        const right=reveal&&room.correct===i
        return <button key={i}
          className={'train-ticket'+(right?' right':reveal?' eliminated':selected?' inspected':'')}
          disabled={host||busy||locked||reveal} aria-pressed={host?undefined:selected}
          onClick={()=>action({type:'answer',round:room.round,stage:room.stage,value:i})}>
          <span className="passenger"><b>{names[i]}</b>
            {reveal?<span className="votes">{right&&<CheckCircle2/>}{votes.filter(v=>v===i).length}<Users/></span>:
            selected?(inspect?<Search/>:<Check/>):null}
          </span>
          <span className="route-path"><b>{from+1}</b>{stops[from]}<ArrowRight/><b>{to+1}</b>{stops[to]}</span>
          <span className="route-stamp"><Symbol/>{stamp}</span>
          <Voters room={room} value={i}/>
        </button>
      })}</div>
      {reveal&&<div className="evidence"><strong><Ticket/>Key evidence</strong>
        <div>{clues.map(clue=><p key={clue}>{clue}</p>)}</div>
      </div>}
      {!host&&!reveal&&!inspect&&suspicion!==undefined&&!locked&&<p className="inspection">You inspected {names[suspicion]}. You can vote for anyone.</p>}
      {!host&&reveal&&<p className="inspection">{locked?'You voted for '+names[Number(room.answer)]+'.':'You didn’t vote this round.'}</p>}
    </div>
  </section>
}
