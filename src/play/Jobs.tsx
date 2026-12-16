import {ArrowRight, Check, CheckCircle2, LockKeyhole, Users} from 'lucide-react'
import {Face, type Props} from '../players'
import {Hint} from './controls'
import './jobs.css'

export default function Jobs({room,busy,action}:Props){
  const seller=room.players.find(p=>p.id===room.featured)!
  const mine=seller.id===room.me
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const locked=room.answer!==undefined
  const respond=(value:number|string)=>action({type:'answer',round:room.round,stage:room.stage,value})
  const open=room.stage==='pitch'&&!reveal
  const name=mine||room.practice?'You':seller.name
  const intro=<div className="spot-name"><Face player={seller} small/><span>Seller</span></div>
  if(open&&mine)return <section className="sales">
    <div className="pitch-secret">
      <span><LockKeyhole/>Only you see this</span>
      <h1>{room.word}</h1>
    </div>
    <p>Pick up something nearby. Sell it as this product without saying the words above.</p>
    <button className="primary" disabled={busy} onClick={()=>respond('ready')}>Open guesses<ArrowRight/></button>
    <Hint label="Tap when you’ve finished your pitch."/>
  </section>
  if(open)return <section className="sales">
    <img className="pitch-photo" alt="" src="/games/jobs.webp"/>
    {intro}
    <h1>Listen to the pitch</h1>
    <p>{room.practice?'Try pitching a kitchen utensil.':seller.name+' will sell you an everyday object with a new purpose.'}</p>
    <Hint label="You’ll get three choices after the pitch."/>
  </section>
  const choices=room.choices??[]
  const guesses=choices.map((_,i)=>room.players.filter(p=>room.answers?.[p.id]===i))
  const hits=guesses[room.correct??-1]??[]
  const question=reveal?room.stage==='pitch'?'The pitch ended early':'The real pitch':mine?'Guesses are open':'What’s the pitch?'
  return <section className="sales">
    {intro}
    <h1>{question}</h1>
    <div className="pitch-options">{choices.map((job,i)=>{
      const correct=reveal&&i===room.correct
      const selected=room.answer===i
      return <button key={job} className={'choice'+(correct?' winner':selected?' picked':reveal?' faded':'')}
        onClick={()=>respond(i)} disabled={mine||host||busy||reveal||locked}>
        <span className="letter">{'ABC'[i]}</span><span>{job}</span>
        {reveal?<span className="votes">{correct&&<CheckCircle2/>}{guesses[i].length}<Users/></span>:
          selected&&<Check className="chosen"/>}
        {selected&&reveal&&<span className="your-choice">Your guess</span>}
      </button>
    })}</div>
    {reveal?<div className="spot-recap">
      <p>{hits.length?name+' earned '+(hits.length*250).toLocaleString()+' points for the pitch.':
        room.stage==='pitch'?'No votes this time.':'No one guessed the pitch.'}</p>
      <div>{hits.map(p=><Face key={p.id} player={p} small/>)}</div>
    </div>:<Hint label={mine?'You’ll earn 250 points for each correct guess.':locked?'Guess locked in':host?'Vote on your phones.':'Tap the use you think they’re selling.'} positive={locked}/>}
  </section>
}
