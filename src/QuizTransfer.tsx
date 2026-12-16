import {useEffect,useState} from 'react'
import {CheckCircle2,ArrowRight,Smartphone} from 'lucide-react'
import {Modal} from './Dialog'
import {ShareLink} from './SharePreview'
import {previousTriviaIds} from './preferences'
import {proposedQuiz,quizLink,addQuizCards} from './quizHistory'

const questions=(n:number)=>n.toLocaleString()+(n===1?' question':' questions')

export function TakeQuizHistory(){
  const [link]=useState(quizLink)
  const [open,show]=useState(false)
  if(!link)return null
  return <>
    <button className="quiz-transfer" onClick={()=>show(true)} aria-haspopup="dialog">
      <Smartphone/>Take quiz history to another device
    </button>
    {open&&<ShareLink path={link.path} title="Take your quiz history" close={()=>show(false)}
      message="Use our quiz history to avoid repeats next time we host Taptrum."
      help={(link.path.length>1050?'Copy or share the link. This history is too large for a QR code. ':'Scan this code or open the link on another device. ')+'It lists the IDs of '+questions(link.count)+' you’ve seen. Names, answers and scores stay private.'}/>}
  </>
}

export function ImportQuizHistory({preview}:{preview:()=>void}){
  const [proposal,update]=useState(proposedQuiz)
  const [status,setStatus]=useState<'ready'|'saved'|'error'>('ready')
  useEffect(()=>{
    function open(){update(proposedQuiz());setStatus('ready')}
    window.addEventListener('hashchange',open)
    return ()=>window.removeEventListener('hashchange',open)
  },[])
  if(proposal===undefined)return null
  const known=new Set(previousTriviaIds())
  const extra=proposal?.seen.filter(id=>!known.has(id)).length??0
  function close(){
    const url=new URL(location.href)
    url.hash=''
    history.replaceState(history.state,'',url)
    update(undefined)
  }
  const pending=proposal&&extra>0&&status!=='saved'
  return <Modal close={close} className="quiz-import" titleId="history-title">
    {proposal?<>
      {!pending&&<CheckCircle2 className="history-saved"/>}
      <h2 id="history-title">{pending?'Bring over quiz history?':status==='saved'?'Quiz history saved':'You’re up to date'}</h2>
      <p>{pending?'Mark '+questions(extra)+' as seen in this browser. Your existing history stays intact.':
        'This browser remembers '+questions(known.size)+' across Trivia Rush and Bank It.'}</p>
      {pending&&<p>Trivia Rush and Bank It will use this history the next time you host. No names or answers are included.</p>}
      {status==='error'&&<p className="form-error" role="alert">Couldn’t save on this device. Check your browser’s storage settings.</p>}
      <div className="dialog-actions">
        <button className="secondary" onClick={close}>{pending?'Cancel':'Done'}</button>
        {pending?<button className="primary" onClick={()=>setStatus(addQuizCards(proposal)?'saved':'error')}>Save history</button>:
          <button className="primary" onClick={()=>{close();preview()}}>Preview quiz<ArrowRight/></button>}
      </div>
    </>:<>
      <h2 id="history-title">Incomplete history link</h2>
      <p>Try scanning the original code again. Your quiz history hasn’t changed.</p>
      <div className="dialog-actions"><button className="primary" onClick={close}>Back to games</button></div>
    </>}
  </Modal>
}
