import {Check,Repeat2} from 'lucide-react'
import type {Props} from '../players'
import {Hint,Prompt} from './controls'
import Choices from './Choices'
import './social-rounds.css'

export default function Split(props:Props){
  const {room,action,busy}=props
  const {split}=room
  if(!room.debate)return <Choices {...props}/>
  if(!split)return <>
    <Choices {...props}/>
    {room.phase==='play'&&<p className="split-note">A split vote opens a debate. You’ll get one chance to switch.</p>}
  </>
  const {totals,side,switches}=split
  const reveal=room.phase==='reveal'
  const counts=reveal?[0,1].map(i=>Object.values(room.answers??{}).filter(value=>value===i).length):totals
  const host=room.me==='host'
  const locked=room.answer!==undefined
  const tie=counts[0]===counts[1]
  const title=reveal?tie?'It’s a tie!':counts[0]>counts[1]?'Side A wins':'Side B wins':'Make your case'
  const summary=!switches?'Everyone stayed put.':switches===1?'One person switched sides.':switches+' people switched sides.'
  return <section className="split-debate">
    <Prompt title={title} caption={reveal?'Final vote':'Debate · First vote'}/>
    <div className="split-sides">
      {room.choices!.map((choice,i)=>{
        const keep=side===i
        const picked=room.answer===i
        const winner=reveal&&(tie||counts[i]>counts[1-i])
        return <button className={'choice'+(winner?' winner':'')+(picked?' picked':'')} key={i}
          disabled={host||side===undefined||busy||locked||reveal}
          onClick={()=>action({type:'answer',value:i,round:room.round,stage:'debate'})}>
          <span className="split-votes"><b className="letter">{'AB'[i]}</b>
            <span>{reveal&&<small>{totals[i]} → </small>}{counts[i]} {counts[i]===1?'vote':'votes'}</span>
          </span>
          <span>{choice}</span>
          {side!==undefined&&(!locked&&!reveal?<strong>{keep?<><Check/>Stay</>:<><Repeat2/>Switch</>}</strong>:
            picked?<strong><Check/>{keep?'Stayed':'Switched'}</strong>:null)}
        </button>
      })}
    </div>
    {reveal?<p className="fact">{summary} {tie?'Both sides earn 500 each.':'The winning side earns 500 each.'}</p>:
      <Hint positive={locked} label={host?'Defend your side out loud. Voters can stay or switch once.':
        side===undefined?'You missed the first vote. Join the debate out loud.':
        locked?'Final choice locked. See if you can win someone over.':
        'Defend your choice, then stay or switch. If time runs out, your first pick stands.'}/>}
  </section>
}
