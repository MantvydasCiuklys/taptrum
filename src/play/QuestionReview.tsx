import {useState} from 'react'
import {Check,CheckCircle2,CircleMinus,Flag,RefreshCw} from 'lucide-react'
import {Modal,ModalTitle} from '../Dialog'
import type {Props} from '../players'
import type {Room} from '../protocol'
import './question-review.css'

export function reviewPending(room:Room){
  return room.questionReview?.state==='control'&&room.questionReview.requests>0
}

export function VoidResult({room}:{room:Room}){
  return <section className="void-result" role="status">
    <CircleMinus/>
    <h1>Question voided</h1>
    <p>{room.prompt}</p>
    <strong>{room.vault?'Bank '+room.vault.bank.toLocaleString()+' · Pot '+room.vault.pot.toLocaleString():'Scores restored'}</strong>
    <p>{room.vault&&room.round===room.total?'The previous pot is safe in the bank.':'This question won’t count.'}</p>
  </section>
}

function ReviewActions({room,busy,action}:Props){
  const [dialog,open]=useState<'manual'|'resume'>()
  const review=room.questionReview
  if(review?.state!=='control')return null
  const {requests,replace}=review
  const waiting=requests>0
  const tally=requests+(requests===1?' challenge':' challenges')
  const original=room.correct==null?'':room.choices?.[room.correct]
  function show(){
    if(room.endAt&&(room.autoNext||room.flow?.kind==='next'))action({type:'hold',review:true},()=>open('resume'))
    else open('manual')
  }
  function close(){
    open(undefined)
    if(dialog!=='resume'||waiting||busy)return
    if(room.flow?.held)action({type:'holdAdvance',held:false})
    else if(room.autoNext&&!room.endAt)action({type:'autoNext',on:true})
  }
  function decide(decision:'keep'|'void'|'replace'){
    action({type:'reviewQuestion',decision,resume:dialog==='resume'},()=>open(undefined))
  }
  return <>
    <button className={waiting?'secondary challenged':'text-button'} disabled={busy} onClick={show} aria-haspopup="dialog">
      <Flag/>{waiting?tally+' · Review':'Review question'}
    </button>
    {dialog&&<Modal pinned close={close} className="question-decision">
      <ModalTitle>Review question</ModalTitle>
      <div className="decision-prompt">
        <small>{waiting?tally:'Round '+room.round}</small>
        <strong>{room.prompt}</strong>
        <p>Listed answer · {original}</p>
      </div>
      <div className="decision-list">
        <button disabled={busy} onClick={()=>decide('keep')}>
          <CheckCircle2/><span>Keep result<small>Leave this round’s points as scored.</small></span>
        </button>
        {replace&&<button disabled={busy} onClick={()=>decide('replace')}>
          <RefreshCw/><span>Replace question<small>Undo the score and replay this round with a new built-in question.</small></span>
        </button>}
        <button disabled={busy} onClick={()=>decide('void')}>
          <CircleMinus/><span>Void question<small>{room.game==='vault'?'Restore the bank and pot. Skip this question.':'Undo the points and skip this question.'}</small></span>
        </button>
      </div>
      {!replace&&<p>{room.replacement?'One replacement per round.':room.custom?.mode==='only'?'This game uses only your own questions.':'No spare questions in this selection.'}</p>}
    </Modal>}
  </>
}

export function QuestionReview(props:Props){
  const {room,busy,action}=props
  const review=room.questionReview
  if(!review||room.display||review.state==='void'||room.practice)return null
  return <div className="question-review" role="status">
    {review.state==='control'?<ReviewActions {...props}/>:
      review.state==='keep'?<><Check/>Result stands</>:
      review.state==='requested'?<><Flag/>Sent to the host for review</>:
      review.state==='guest'&&review.left>0?
        <button className="text-button" disabled={busy} onClick={()=>action({type:'challengeQuestion'})}>
          <Flag/>Challenge answer <small>{review.left} left</small>
        </button>:<>Both challenges used this game</>}
  </div>
}
