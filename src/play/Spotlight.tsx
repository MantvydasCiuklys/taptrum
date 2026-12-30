import {ArrowLeft,Check,CheckCircle2,Users} from 'lucide-react'
import {Face,Voters,type Props} from '../players'
import {Hint} from './controls'
import NumberPad from './NumberPad'
import {useDraft} from './useDraft'
import './spotlight.css'

export default function Spotlight({room,busy,action}:Props){
  const [draft,choose]=useDraft(room)
  const star=room.players.find(p=>p.id===room.featured)!
  const mine=star.id===room.me
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const locked=room.answer!==undefined
  const choices=room.choices!
  const pick=locked?Number(room.answer):/^[0-3]$/.test(draft)?Number(draft):undefined
  const votes=choices.map((_,i)=>room.players.filter(p=>p!==star&&room.answers?.[p.id]===i))
  const matched=room.correct===undefined?[]:votes[room.correct]
  const send=(value:number,prediction?:number)=>action({type:'answer',value,prediction,round:room.round})
  const name=mine?'You':star.name
  const showCount=mine&&!reveal&&!locked&&pick!==undefined
  const guide=mine?'Your turn in the spotlight':room.practice?'You’re in the spotlight':'What would '+star.name+' pick?'
  const recap=room.correct===undefined?'No answer this turn':name+' chose “'+choices[room.correct]+'”'
  return <section className="spotlight">
    <div className="spot-name"><Face player={star} small/><span>In the spotlight</span></div>
    {showCount?<div className="predict-friends">
      <h1>How many friends will guess your answer?</h1>
      <button className="change-pick secondary" disabled={busy} onClick={()=>choose('')}>
        <ArrowLeft/><b>{choices[pick]}</b><span>Change</span>
      </button>
      <NumberPad count={room.players.filter(p=>!p.left||p.answered).length} disabled={busy} choose={i=>send(pick,i)}/>
      <Hint label="Tap a number to lock in both picks."/>
    </div>:<>
      <h1>{room.prompt}</h1>
      <p className="spot-guide">{reveal?recap:guide}</p>
      <div className="quiz-grid">{choices.map((text,i)=>{
        const winner=reveal&&room.correct===i
        const selected=pick===i
        return <button key={i} className={'choice'+(winner?' winner':selected?' picked':reveal?' faded':'')}
          disabled={host||busy||locked||reveal} onClick={()=>mine?choose(String(i)):send(i)}>
          <span className="letter">{'ABCD'[i]}</span><span>{text}</span>
          {reveal?<span className="votes">{winner&&<CheckCircle2/>}{votes[i].length}<Users/></span>:selected&&<Check className="chosen"/>}
          <Voters room={room} value={i} except={star.id}/>
          {selected&&reveal&&<span className="your-choice">Your pick</span>}
        </button>
      })}</div>
      {reveal?room.correct===undefined?<Hint label="No points awarded."/>:<div className="spot-recap">
        <p>{name} predicted <b>{room.prediction}</b> {room.prediction===1?'match':'matches'} · <b>{matched.length}</b> guessed right</p>
        {room.prediction===matched.length?<p className="positive">Exact! +500</p>:<p>An exact prediction earns 500.</p>}
      </div>:<Hint positive={locked} label={locked?mine?'Locked in · You predicted '+room.prediction+' '+(room.prediction===1?'match':'matches'):'Guess locked in':
        host?'Everyone guesses the featured player’s answer in secret.':mine?'Pick an answer, then predict how many will match you.':'Tap your guess. Keep it secret until the reveal.'}/>}
    </>}
  </section>
}

export function MutualPicks({room}:Pick<Props,'room'>){
  const names=(id:string)=>room.players.find(p=>p.id===id)?.name
  const title=(room.mutual!.length===1?'One pair':room.mutual!.length+' pairs')+' guessed each other’s answers'
  if(room.display)return <p className="mutual-picks">{title} · See pairs on your phone</p>
  return <details className="mutual-picks">
    <summary>{title}</summary>
    <div>{room.mutual!.map(([a,b])=><span key={a+b}>{names(a)} &amp; {names(b)}</span>)}</div>
  </details>
}
