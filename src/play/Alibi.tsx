import {useState} from 'react'
import {Check,ChevronRight,Fingerprint,LockKeyhole,ScanSearch,X} from 'lucide-react'
import {validInterview,validQuestions} from '../../shared/alibi.mjs'
import type {Props} from '../players'
import type {Room} from '../protocol'
import {useDraft} from './useDraft'
import './alibi.css'

const nameOf=(room:Room,id:string)=>room.players.find(p=>p.id===id)?.name??'Guest'

function Case({room}:{room:Room}){
  const {place,suspects}=room.alibi!
  const studying=room.stage==='memorize'
  return <>
    <span className="alibi-role"><Fingerprint/>{studying?'The mystery':'Separate interviews'}</span>
    <h1>{room.prompt}</h1>
    <p>{suspects.map(id=>nameOf(room,id)).join(' and ')} say they were at {place}.</p>
    <div className="alibi-clues">{room.alibi!.details?.map(({topic,question,selections})=>
      <div key={topic}>{studying?<><LockKeyhole/>{topic}</>:<>
        {selections!==undefined&&<small>{voteLabel(selections)}</small>}{question}
      </>}</div>)}</div>
    <p>{studying?(room.alibi!.solo?'Detective, choose all three details to test.':'Detectives, pick a detail to test. The top three make the interview.'):
      'Suspects, answer in silence. Will both remember each detail?'}</p>
  </>
}

const voteLabel=(votes:number)=>votes?votes+(votes===1?' vote':' votes'):'Random pick'

function Memorize({room,busy,action}:Props){
  const {details=[],place,suspects,solo}=room.alibi!
  const [draft,setDraft]=useDraft(room)
  const suspect=suspects.includes(room.me)
  const done=room.answer!==undefined
  const partner=suspects.find(id=>id!==room.me)!
  const selected=done?String(room.answer):draft
  const picked=(i:number)=>selected.includes(String(i))
  function choose(i:number){
    if(!solo)return action({type:'answer',value:i,round:room.round})
    setDraft(picked(i)?selected.replace(String(i),''):selected+i)
  }
  if(done&&suspect)return <>
    <span className="alibi-role"><LockKeyhole/>Suspect</span>
    <h1>Ready for the interview</h1>
    <p role="status">Keep your alibi to yourself until the questions arrive.</p>
  </>
  return <>
    <span className="alibi-role">{suspect?<><LockKeyhole/>Suspect</>:<><ScanSearch/>Detective</>}</span>
    <h1>{suspect?'Remember these details':solo?'Pick three details to test':'Which detail should we test?'}</h1>
    <p className="alibi-incident">{room.prompt}</p>
    <p>{suspect?'You and '+nameOf(room,partner)+' were at '+place+'. Study in silence. Ready hides the details.':
      suspects.map(id=>nameOf(room,id)).join(' and ')+' say they were at '+place+'.'}</p>
    <div className={'alibi-clues'+(suspect?' private':'')}>
      {details.map(({topic,remember},i)=>suspect?<div key={topic}><small>{topic}</small>{remember}</div>:
        <button key={topic} disabled={busy||done||solo&&selected.length===3&&!picked(i)} aria-pressed={picked(i)}
          onClick={()=>choose(i)}>{topic}{picked(i)&&<Check/>}</button>)}
    </div>
    {done?<p className="alibi-done" role="status"><Check/>{solo?'Three questions locked':'Pick locked. The top three details get tested.'}</p>:
      suspect?<button className="primary alibi-submit" disabled={busy}
        onClick={()=>action({type:'answer',value:'ready',round:room.round})}>I’m ready <ChevronRight/></button>:
      solo?<button className="primary alibi-submit" disabled={busy||!validQuestions(selected)}
        onClick={()=>action({type:'answer',value:selected,round:room.round})}>
        <span aria-live="polite">{validQuestions(selected)?'Lock questions':selected.length+' of 3 picked'}</span><ChevronRight/>
      </button>:
        <p>Pick one. The top three details get tested.</p>}
  </>
}

function Interview({room,busy,action}:Props){
  const {suspects,details=[]}=room.alibi!
  const suspect=suspects.includes(room.me)
  const [draft,setDraft]=useDraft(room)
  const locked=typeof room.answer==='string'
  const value=locked?String(room.answer):draft.padEnd(3,'-')
  const complete=validInterview(value,suspect)
  const [index,show]=useState(()=>Math.max(0,value.indexOf('-')))
  const detail=details[index]
  const choices=(i:number)=>details[i].options??['At least one miss','Both right']
  function select(index:number,choice:number){
    const digits=value.split('')
    digits[index]=String(choice)
    setDraft(digits.join(''))
    if(digits.includes('-'))show(digits.indexOf('-'))
  }
  return <>
    <span className="alibi-role">{suspect?<><LockKeyhole/>Answer in silence</>:<><ScanSearch/>Predict the result</>}</span>
    {locked?<><h1>{suspect?'Statement sealed':'Predictions locked'}</h1>
      <div className="alibi-sealed">{details.map(({topic},i)=><div key={topic}><span>{topic}</span><strong>{choices(i)[Number(value[i])]}</strong></div>)}</div>
      <p>Keep it to yourself until the reveal.</p>
    </>:<>
      <div className="alibi-steps" role="group" aria-label="Interview questions">
        {details.map(({topic},i)=><button key={topic} aria-label={'Question '+(i+1)+' · '+topic+' · '+(choices(i)[Number(value[i])]??'Unanswered')}
          className={value[i]!=='-'?'answered':''} aria-current={index===i?'step':undefined} onClick={()=>show(i)}>
          <span>{value[i]!=='-'?<Check/>:i+1}</span><small>{topic}</small>
        </button>)}
      </div>
      <h1 aria-live="polite">{detail.question}</h1>
      <p>{detail.selections!==undefined&&voteLabel(detail.selections)+' · '}
        {suspect?'Choose the detail you saw.':'Will both suspects remember this one?'}</p>
      <div className="alibi-options" role="group" aria-label={detail.question}>{choices(index).map((text,i)=>
        <button key={i} aria-pressed={value[index]===String(i)} disabled={busy} onClick={()=>select(index,i)}>{text}</button>)}</div>
      <button className="primary alibi-submit" disabled={!complete||busy}
        onClick={()=>action({type:'answer',value,round:room.round})}>
        {complete?suspect?'Seal statement':'Lock predictions':value.replaceAll('-','').length+' of 3 answered'}<ChevronRight/>
      </button>
    </>}
  </>
}

function Report({room}:{room:Room}){
  const {suspects,complete,report=[],detectives=0,interrupted}=room.alibi!
  if(interrupted)return <>
    <span className="alibi-role"><Fingerprint/>Case closed early</span>
    <h1>{nameOf(room,interrupted)} left before giving a statement</h1>
    <p>Both suspects must answer. No points this round.</p>
  </>
  const hits=report.filter(line=>line.both).length
  const detective=!suspects.includes(room.me)
  return <>
    <span className="alibi-role"><Fingerprint/>The evidence</span>
    <h1>{complete?hits===3?'A perfect alibi!':hits+' of 3 details held up':'Incomplete interview'}</h1>
    {!complete&&<p>No prediction points without both statements.</p>}
    <div className="alibi-report">
      {report.map(({topic,original,replies,both,predicted},i)=>{
        const correct=typeof room.answer==='string'&&Number(room.answer[i])===Number(both)
        const called=both?predicted:detectives-predicted
        const mine=replies[suspects.indexOf(room.me)]
        return <article key={topic}>
          <div className={'alibi-detail'+(both?' both':'')}>
            <small>{topic}</small><strong>{original}</strong>
          </div>
          {replies.map((reply,j)=><div key={j} className={'alibi-reply'+(reply===original?' right':'')}>
            <span>{suspects[j]===room.me?'You':nameOf(room,suspects[j])}</span>
            <b>{reply??'No reply'}</b>
            {reply===original?<Check aria-label="Correct"/>:<X aria-label="Miss"/>}
          </div>)}
          {complete&&(!detective||!!detectives)&&<footer>
            {!detective?(both?'Both remembered · +300':mine===original?'You remembered · +100':'You missed this detail'):
              room.answer!==undefined?(correct?'You called it · +300':'Missed prediction'):
              detectives===1?(called?'Detective called it':'Detective missed'):
              called+' of '+detectives+' detectives called it'}
          </footer>}
        </article>
      })}
    </div>
  </>
}

export default function Alibi(props:Props){
  const {room}=props
  return <section className="alibi-game">
    {room.phase==='reveal'?<Report room={room}/>:room.me==='host'?<Case room={room}/>:
      room.stage==='memorize'?<Memorize {...props}/>:<Interview {...props}/>}
  </section>
}
