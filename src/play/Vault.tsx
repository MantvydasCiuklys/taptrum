import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import {Check, CheckCircle2, ChevronDown, Coins, Landmark, LockKeyhole, TrendingUp, Vault as Safe, X} from 'lucide-react'
import {Face,type Props} from '../players'
import {Hint} from './controls'
import Choices from './Choices'
import {QuizArt} from './QuizArt'
import './vault.css'

type View=Pick<Props,'room'>

function Balances({room}:View){
  const {bank,pot}=room.vault!
  return <div className="balances">
    <div><Landmark/>Bank<b>{bank.toLocaleString()}</b></div>
    <div><Coins/>Pot<b>{pot.toLocaleString()}</b></div>
  </div>
}

function Council({room,action,busy}:Props){
  const host=room.me==='host'
  const {pot,eligible,guess,banking}=room.vault!
  const players=room.players.filter(p=>eligible.includes(p.id))
  // The expert and pot votes are one private, recoverable decision.
  const [draft,setDraft]=useDraft(room)
  const [pick,stake]=draft.split('|')
  const safe=stake==='bank'?true:stake==='risk'?false:undefined
  const locked=room.answer!==undefined
  const bank=locked?banking:safe
  const selected=locked?room.answer:pick
  const friend=players.find(p=>p.id===selected)
  const ready=!!friend&&(pot===0||bank!=null)
  function lock(){
    if(!friend||!ready||busy||locked)return
    action({type:'answer',round:room.round,stage:'back',value:friend.id,bank})
  }
  useLastCall(room,locked,lock)
  return <div className="council">
    <h1>{players.length===1?'Only '+players[0].name+' answered':'Whose answer do you trust?'}</h1>
    <p className="council-help">{room.category} · {host?'Vote for one player on your phone.':room.practice||guess!=null?'Vote for one player. You can back yourself.':'You didn’t answer in time. Trust someone who did.'}</p>
    <p className="council-question"><QuizArt id={room.quizArt}/>{room.prompt}</p>
    {guess!=null&&<p className="sealed-guess">Your answer: <b>{room.choices?.[guess]}</b></p>}
    <div className="backers">
      {players.map(p=><button key={p.id} disabled={locked||busy||host}
        aria-pressed={!host?selected===p.id:undefined} onClick={()=>setDraft(p.id+'|'+(stake??''))}>
        <Face small player={p}/>{selected===p.id?<Check/>:p.id===room.me&&!room.practice&&<small>You</small>}
      </button>)}
    </div>
    {pot>0?<div className="vault-risk">
      <h2>Bank {pot.toLocaleString()} or risk it?</h2>
      <div>
        <button aria-pressed={bank===true} disabled={locked||busy||host} onClick={()=>setDraft(pick+'|bank')}>
          <LockKeyhole/><b>Bank it</b><span>Keep the pot.<br/>Play for 500.</span>
        </button>
        <button aria-pressed={bank===false} disabled={locked||busy||host} onClick={()=>setDraft(pick+'|risk')}>
          <TrendingUp/><b>Risk it</b><span>Win 1,000 more<br/>or lose the pot.</span>
        </button>
      </div>
    </div>:<p className="vault-stake">If they’re right, 500 points go in the pot.</p>}
    {!host&&(!locked?<button className="primary" disabled={!ready||busy} onClick={lock}><Check/>Lock in vote</button>:
      <Hint positive label={'Backed '+(friend?.id===room.me?'yourself':friend?.name)+(pot>0?' · '+(bank?'Bank it':'Risk it'):'')}/>)}
  </div>
}

function Recap({room}:View){
  const {selected,tied,guesses={},ballots={},previousPot=0,banked,stake,won}=room.vault!
  const expert=room.players.find(p=>p.id===selected)
  const answer=selected?guesses[selected]:undefined
  const votes=Object.values(ballots)
  const supporters=Object.values(room.answers??{})
  const names=room.players.filter(p=>guesses[p.id]!=null)
  const own=guesses[room.me]
  const rows=names.map(p=>{
    const right=guesses[p.id]===room.correct
    return <div key={p.id} className={right?'right':''}>
      <Face player={p} small me={room.me}/>
      <span className={right?'positive':''}>{room.choices![guesses[p.id]]}</span>
    </div>
  })
  const banks=votes.filter(Boolean).length
  const last=room.round===room.total
  const award=(stake??0)+(last&&!banked?previousPot:0)
  const value=won?'+'+award.toLocaleString()+(last?' banked':' in the pot'):
    !banked&&previousPot?'Lost '+previousPot.toLocaleString():'No points this round'
  return <div className="vault-recap">
    <h1>{value}</h1>
    {!!previousPot&&<p>{banked?'Banked '+previousPot.toLocaleString()+' first':'Risked '+previousPot.toLocaleString()}{votes.length>0?' · '+banks+' bank, '+(votes.length-banks)+' risk':''}</p>}
    <div className="final-answer">
      <h2><QuizArt id={room.quizArt}/>{room.prompt}</h2>
      {expert&&answer!=null?<div className={'expert'+(won?' correct':'')}>
        <Face player={expert} small/><span>{room.choices![answer]}</span>{won?<CheckCircle2/>:<X/>}
      </div>:<p>No one submitted an answer.</p>}
      {!won&&<p className="positive">Correct answer · {room.choices?.[room.correct!]}</p>}
      {expert&&<p>{!supporters.length?'Picked at random because nobody voted.':
        tied?.length?'A tie. '+expert.name+' was drawn at random.':
        supporters.filter(id=>id===selected).length+' of '+supporters.length+' votes for '+expert.name}</p>}
    </div>
    {room.fact&&<p>{room.fact}</p>}
    {names.length>0&&(room.me==='host'?<div className="vault-answers">{rows}</div>:<>
      {own!=null&&own!==answer&&<p className={own===room.correct?'positive':''}>
        {own===room.correct?'You had it right!':'You said '+room.choices![own]+'.'}</p>}
      <details><summary>Everyone’s answers<ChevronDown/></summary>{rows}</details>
    </>)}
  </div>
}

export function VaultTotal({room}:View){
  const {hits,total,perfect}=room.team!
  return <>
    <Safe className="trophy"/>
    <h1>{room.vault!.bank.toLocaleString()} points banked</h1>
    <p>Bank It · Team result</p>
    <div className="team-totals">
      <div><strong>{hits} / {total}</strong><span>Correct picks</span></div>
      <div><strong>{perfect} / {total}</strong><span>Everyone correct</span></div>
    </div>
  </>
}

export default function Vault(props:Props){
  const {room}=props
  return <section className="vault">
    <Balances room={room}/>
    {room.phase==='reveal'?<Recap room={room}/>:room.stage==='back'?<Council {...props}/>:<Choices {...props}/>}
  </section>
}
