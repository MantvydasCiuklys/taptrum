import {useState} from 'react'
import {Check,CheckCircle2,Landmark,LockKeyhole,Send,List} from 'lucide-react'
import {Modal,ModalTitle} from '../Dialog'
import Avatar from '../Avatar'
import {Voters,type Props} from '../players'
import {Responses} from './Responses'
import {useDraft} from './useDraft'
import {returnSends} from './returnKey'
import {useLastCall} from './useLastCall'
import {useDisplayPages} from './useDisplayPages'
import './curio.css'

const letter=(index:number)=>String.fromCharCode(65+index)
const limit=80

// Demonstrate the bluff with a familiar, unrelated object. Rotate the
// examples so players have different starting points on the same round.
const examples=[
  ['a binder clip','A clamp for pressing the seams of doll-sized shoes'],
  ['a tea strainer','A silver sieve for dusting wigs with scented powder'],
  ['a corkscrew','A tool for pulling wooden pegs from a ship’s deck'],
  ['a rolling pin','A cylinder for smoothing the creases out of old maps'],
  ['a thimble','A tiny bell worn on a falcon’s ankle during training'],
  ['a whisk','A wire brush for lifting soot from the neck of an oil lamp'],
  ['a shoehorn','A polished slide for guiding coins into a narrow safe'],
]

function Write({room,busy,action}:Props){
  const [draft,edit]=useDraft(room)
  const host=room.me==='host'
  const submitted=room.answer!==undefined
  const text=draft.trim()
  const seat=Math.max(0,room.players.findIndex(p=>p.id===room.me))
  const [object,example]=examples[(Math.max(0,room.round-1)+seat)%examples.length]
  const send=()=>{if(!busy&&!submitted&&text)action({type:'answer',round:room.round,value:text})}
  useLastCall(room,submitted,send)
  return <section className="curio curio-write">
    <header>
      <span className="curio-kicker"><Landmark/>Exhibit {String(room.round).padStart(2,'0')}</span>
      <h1>{room.prompt}</h1>
      {(host||!submitted)&&<p>Invent a believable fake use.{host?' Write your label on your phone.':' Your draft goes in when time runs out.'}</p>}
    </header>
    {!host&&submitted?<div className="curio-sent" role="status">
      <strong><CheckCircle2/>Label sent</strong>
      <p>Keep it secret. Next, everyone votes for the real label.</p>
    </div>:<>
      <div className="curio-example">
        <span>Example bluff for {object}</span>
        <q>{example}</q>
      </div>
      {host?<Responses room={room}/>:<form className="curio-form" onSubmit={e=>{
        e.preventDefault()
        send()
      }}>
        <label>Your fake label
          <textarea {...returnSends} rows={3} maxLength={limit} autoComplete="off" value={draft}
            placeholder="What might it do?" onChange={e=>edit(e.target.value.replace(/[\r\n]+/g,' '))}/>
        </label>
        <div>
          <span>{draft.length} / {limit}</span>
          <button className="primary" disabled={busy||!text}>Send label<Send/></button>
        </div>
      </form>}
    </>}
  </section>
}

const heading=(noun:string)=>noun[0].toUpperCase()+noun.slice(1)

type LabelsProps=Props&{highlights?:boolean;noun?:'label'|'title';locked?:boolean}
// Also used for the titles in Frame Job, where an artist's own ballot is locked.
export function Labels({room,busy,action,highlights=false,noun='label',locked=false}:LabelsProps){
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const chosen=host?undefined:room.answer
  const choices=room.choices??[]
  const votes=Object.values(room.answers??{})
  const entries=choices.map((label,i)=>({label,i,count:votes.filter(v=>v===i).length}))
  const shown=highlights?entries.filter(({i,count})=>i!==room.correct&&count>0)
    .sort((a,b)=>b.count-a.count).slice(0,4):entries
  const {visible,index,pages}=useDisplayPages(room,shown,noun==='title'||room.tvDistance?4:6,4200)
  if(!shown.length)return null
  return <><div className={'curio-labels'+(highlights?' curio-highlights':'')} role="group" aria-label={heading(noun)+'s'}>
    {visible.map(({label,i,count})=>{
      const real=reveal&&room.correct===i
      const authorId=reveal?room.authors?.[i]:undefined
      const author=authorId?room.players.find(p=>p.id===authorId):undefined
      const mine=!host&&(room.mine===i||authorId===room.me)
      const picked=chosen===i
      const style='curio-label'+(real?' genuine':'')+(picked?' picked':'')+(mine?' own':'')
      const contents=<>
        <span className="curio-letter">{letter(i)}</span>
        <span className="curio-copy">{label}
          {picked&&<small><Check/>Your pick</small>}
          {mine&&!reveal&&<small><LockKeyhole/>Your {noun}</small>}
        </span>
        {reveal&&<span className="curio-credit">
          <span>{real?<><CheckCircle2/>Real {noun}</>:author?
            <><Avatar index={author.avatar} size={23}/>{mine?'Your '+noun:author.name}</>:
            authorId?'Former guest':<><Landmark/>House bluff</>}
          </span>
          <span className="curio-tally"><Voters room={room} value={i}/><b>{count} {count===1?'vote':'votes'}</b></span>
        </span>}
      </>
      return host||reveal?<article key={i} className={style}>{contents}</article>:
        <button key={i} className={style} aria-pressed={picked}
          disabled={busy||chosen!==undefined||mine||locked}
          onClick={()=>action({type:'answer',round:room.round,value:i})}>{contents}</button>
    })}
  </div>
    {pages>1&&<p className="curio-page">{heading(noun)}s · {index+1} / {pages}</p>}
  </>
}

export default function Curio(props:Props){
  const {room}=props
  const [all,show]=useState(false)
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const voted=!host&&room.answer!==undefined
  const summary=reveal&&host&&(room.choices?.length??0)>3
  const votes=Object.values(room.answers??{})
  const right=votes.filter(vote=>vote===room.correct).length
  const fooled=votes.filter(vote=>vote===room.mine).length
  if(!reveal&&room.stage==='write')return <Write {...props}/>
  return <section className={'curio '+(reveal?'curio-reveal':'curio-vote')}>
    {reveal?<header className="curio-truth">
      <div>
        <span className="curio-kicker"><CheckCircle2/>Real label {room.correct!==undefined&&'· '+letter(room.correct)}
          {summary&&<span>· {right} {right===1?'vote':'votes'}</span>}
          {summary&&<Voters room={room} value={room.correct!}/>}
        </span>
        <h1>{room.prompt}</h1>
        {room.correct!==undefined&&<strong>{room.choices?.[room.correct]}</strong>}
        {!host&&<span className="curio-outcome">
          {typeof room.answer!=='number'?'No vote':room.answer===room.correct?'You found it!':'You picked '+letter(room.answer)}
          {room.mine!==undefined&&' · '+fooled+(fooled===1?' vote':' votes')+' for your bluff'}
        </span>}
      </div>
      {room.fact&&<p>{room.fact}</p>}
    </header>:<header>
      <h1>{room.prompt}</h1>
      <p role="status" className={voted?'curio-locked':''}>
        {voted?<><CheckCircle2/>Vote locked in</>:host?'Which label is real? Vote on your phone.':'Tap the label you think is real.'}
      </p>
    </header>}
    <Labels {...props} highlights={summary}/>
    {summary&&<button className="text-button show-curio" onClick={()=>show(true)}><List/>All {room.choices?.length} labels</button>}
    {all&&<Modal close={()=>show(false)} className="curio-complete">
      <ModalTitle>{room.prompt} · All labels</ModalTitle>
      <Labels {...props}/>
    </Modal>}
  </section>
}
