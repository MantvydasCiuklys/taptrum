import {useState} from 'react'
import {useLastCall} from './useLastCall'
import {useDraft} from './useDraft'
import {Check,Merge,Send,Undo2} from 'lucide-react'
import {Modal,ModalTitle} from '../Dialog'
import {Face, type Props} from '../players'
import {Prompt,Hint} from './controls'
import {Responses} from './Responses'
import {useDisplayPages} from './useDisplayPages'
import './perform.css'
import './social-rounds.css'
import './answer-details.css'

function Review({room,busy,action}:Props){
  const [dialog,open]=useState<{resume:boolean}>()
  const [selection,select]=useState<{revision:number;indexes:number[]}>()
  const revision=room.matchRevision??0
  const indexes=selection?.revision===revision?selection.indexes:[]
  const groups=room.matches??[]
  const count=groups.reduce((n,group,index)=>n+(indexes.includes(index)?group.ids.length:0),0)
  const canEdit=!room.display&&(room.practice?room.me!=='host':room.me==='host'||room.me===room.remote)
  if(!canEdit||(!room.canUndoMatch&&groups.length<2))return null
  function show(){
    select(undefined)
    if(room.endAt&&(room.autoNext||room.flow?.kind==='next')){
      action({type:'hold'},()=>open({resume:true}))
    }else open({resume:false})
  }
  function close(){
    if(busy)return
    if(dialog?.resume){
      if(room.flow?.held)action({type:'holdAdvance',held:false})
      else if(room.autoNext&&!room.endAt)action({type:'autoNext',on:true})
    }
    open(undefined)
  }
  function toggle(index:number){
    select({revision,indexes:indexes.includes(index)?indexes.filter(i=>i!==index):[...indexes,index]})
  }
  return <>
    <button className="secondary match-review-toggle" aria-haspopup="dialog" disabled={busy} onClick={show}><Merge/>Review matches</button>
    {dialog&&<Modal pinned close={close} className="match-review">
      <ModalTitle>Review matches</ModalTitle>
      <p>Pick answers that mean the same thing. Everyone in the new group scores 250 per match.</p>
      <div className="review-answers">
        {groups.map((group,i)=><button key={group.ids[0]} className="secondary" disabled={busy} aria-pressed={indexes.includes(i)} onClick={()=>toggle(i)}>
          <span>{indexes.includes(i)&&<Check/>}</span>
          <b>{[group.text,...group.also??[]].join(' · ')}</b>
          <small>{group.ids.length===1?'1 player':group.ids.length+' players'}</small>
        </button>)}
      </div>
      <div className="review-actions">
        <p role="status">{indexes.length>1?count+' players · '+(count-1)*250+' points each':
          groups.length===1?'All answers matched.':room.canUndoMatch?'Scores updated. You can undo the last merge.':'Choose at least two answers.'}</p>
        <button className="secondary" disabled={!room.canUndoMatch||busy}
          onClick={()=>action({type:'reviewMatches',round:room.round,revision,undo:true})}><Undo2/>Undo</button>
        {indexes.length>1?<button className="primary" disabled={busy}
          onClick={()=>action({type:'reviewMatches',round:room.round,revision,groups:indexes})}>Merge {indexes.length} answers</button>:
          <button className="primary" disabled={busy} onClick={close}>{dialog.resume?'Done & resume':'Done'}</button>}
      </div>
    </Modal>}
  </>
}

export default function Sync({room,busy,action}:Props){
  const [value,setValue]=useDraft(room)
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const locked=room.answer!==undefined
  const send=()=>{
    if(value.trim()&&!busy&&!locked)action({type:'answer',round:room.round,value:value.trim()})
  }
  useLastCall(room,locked,send)
  const groups=room.matches??[]
  const biggest=groups[0]?.ids.length??0
  const all=biggest>1&&biggest===room.players.length
  const featured=groups.filter((g,i)=>g.ids.length>1||g.ids.includes(room.me)||(biggest===1&&i<2))
  const shown=groups.length>4&&featured.length&&!host?featured:groups
  const more=groups.filter(g=>!shown.includes(g))
  const {visible,index,pages}=useDisplayPages(room,shown,room.tvDistance?4:6,3900)
  const results=(items:typeof groups)=><div className="pair-groups">{items.map(group=>
    <section key={group.ids[0]} className={group.ids.length>1?'matched':''}>
      <h3>{room.display&&group.also&&[group.text,...group.also].join(' · ').length>72?
        group.text+' + '+group.also.length+' more':[group.text,...group.also??[]].join(' · ')}</h3>
      <div>{room.players.filter(p=>group.ids.includes(p.id)).map(p=>
        <Face key={p.id} player={p} small me={room.me}/>
      )}</div>
      {group.ids.length>1&&<b>+{((group.ids.length-1)*250).toLocaleString()} each</b>}
    </section>
  )}</div>
  const caption=reveal?(all?'Everyone matched!':biggest>1?'The matches':biggest?'No matches this time':'No answers this time'):'Think alike'
  const intro='Type what you think your friends will type.'
  return <>
    <Prompt title={room.prompt} caption={caption+(pages>1?' · '+(index+1)+' / '+pages:'')}/>
    {reveal?<><Review room={room} busy={busy} action={action}/>
      {results(visible)}
      {more.length>0&&<details className="more-answers">
        <summary>Show {more.length} more {more.length===1?'answer':'answers'}</summary>
        {results(more)}
      </details>}
    </>:host?<><p className="lead">{intro}</p><Responses room={room}/></>:
    locked?<><Hint label="Answer locked in" positive/>
      <p className="phone-help">Waiting to see who matched…</p></>:
    <form className="sync-entry" onSubmit={e=>{
      e.preventDefault()
      send()
    }}>
      <p>{intro} If time runs out, we send what you have.</p>
      <input placeholder="One short answer" aria-label="Your answer" maxLength={36} autoComplete="off" enterKeyHint="send"
        value={value} onChange={e=>setValue(e.target.value)}/>
      <button className="primary" disabled={busy||!value.trim()}>Lock in<Send/></button>
    </form>}
  </>
}
