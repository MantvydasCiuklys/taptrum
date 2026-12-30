import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import {ArrowRight, Check, PenLine, PencilLine} from 'lucide-react'
import {Face,Voters,type Props} from '../players'
import {Hint,useVisibleAction} from './controls'
import {returnCloses} from './returnKey'
import './edit.css'

function Story({template,details,focus,original}:{
  template:string;details:string[];focus?:number;original?:string[]
}){
  return <h1 className="story-line">{template.split(/(\{[012]\})/g).map((part,i)=>{
    if(i%2===0)return part
    const index=Number(part[1])
    const accented=focus===index
    return <mark key={i} className={accented?'featured':''}>
      <sup>{'ABC'[index]}</sup>{accented&&original?original[index]:details[index]}
    </mark>
  })}</h1>
}

export default function OneEdit({room,busy,action}:Props){
  const [edit,saveEdit]=useDraft(room)
  const picked=/^[012]/.test(edit)?Number(edit[0]):undefined
  const invent=edit[1]==='+'
  const value=edit.slice(2)
  const submit=useVisibleAction<HTMLButtonElement>(picked!==undefined&&!invent)
  const editor=room.players.find(p=>p.id===room.editor)!
  const mine=room.me===room.editor
  const editing=room.stage==='edit'
  const reveal=room.phase==='reveal'
  const host=room.me==='host'
  const answered=room.answer!==undefined
  const choices=room.choices!
  const replacement=invent?value.trim():undefined
  const ready=picked!==undefined&&(!invent||!!replacement&&replacement.toLowerCase()!==choices[picked].toLowerCase())
  const share=()=>{if(ready&&!busy)action({type:'answer',value:picked,replacement,round:room.round})}
  useLastCall(room,!editing||!mine||answered,share)
  if(editing&&!mine)return <div className="story-wait">
    <PenLine className="story-symbol"/>
    <span className="kicker">The storyteller</span>
    <h1>{room.practice?'You’re':editor.name+' is'} changing one detail</h1>
    <p className="hint">Listen to the story, then vote for the part you think is made up.</p>
  </div>
  if(editing) {
    const decoys=room.decoys!
    return <section className="story-edit">
      <span className="kicker">Your true story · Choose one change</span>
      <Story template={room.prompt} details={choices} focus={picked}/>
      <div className="edit-options">
        {choices.map((text,i)=><button key={i} aria-pressed={i===picked}
          onClick={()=>saveEdit(String(i))}>
          <span>{'ABC'[i]}</span><s>{text}</s><ArrowRight/><b>{i===picked&&invent?value.trim()||'Your edit':decoys[i]}</b>
        </button>)}
      </div>
      {picked!==undefined&&(invent?<label className="edit-custom">Replace “{choices[picked]}” with
        <input {...returnCloses} autoFocus maxLength={36} placeholder="Your version" value={value} onChange={e=>saveEdit(picked+'+'+e.target.value)}/>
        <button className="text-button" onClick={()=>saveEdit(picked+'-'+value)}>Use suggestion</button>
      </label>:<button className="text-button" onClick={()=>saveEdit(picked+'+'+value)}><PencilLine/>Write your own instead</button>)}
      <button ref={submit} className="primary share-story" disabled={busy||!ready}
        onClick={share}>
        Show edited story<ArrowRight/>
      </button>
    </section>
  }
  const tally=Object.values(room.answers??{})
  const found=tally.filter(v=>v===room.correct).length
  const story=room.automatic?'Taptrum made the edit':mine||room.practice?'Your story':editor.name+'’s story'
  return <section className={'story-vote'+(reveal?' original-story':'')}>
    <span className="kicker">{reveal?'The true story':story+' · One detail is false'}</span>
    <Story template={room.prompt} details={choices} focus={reveal||mine?room.correct:undefined} original={room.original}/>
    {reveal&&<p className="fact">{room.fact}</p>}
    {host&&!reveal&&!room.automatic&&!room.practice&&<p className="read-aloud">{editor.name}, read your story out loud.</p>}
    {mine&&!reveal?<Hint label={room.automatic?'Taptrum picked a change. The others are voting.':'Read your version out loud. Defend the highlighted detail.'} positive/>:<>
      {!reveal&&<p className="edit-instruction">{answered?'Vote locked in':'Which part was changed?'}</p>}
      <div className="edit-votes">{choices.map((detail,i)=>{
        const correct=reveal&&i===room.correct
        const picked=room.answer===i
        const votes=tally.filter(v=>v===i).length
        return <button key={i} className={correct?'real-edit':picked?'ballot-picked':''}
          disabled={host||reveal||busy||answered||mine} onClick={()=>action({type:'answer',value:i,round:room.round})}>
          <span>{'ABC'[i]}</span><b>{correct?<s>{detail}</s>:detail}</b>
          {picked&&<Check aria-label="Your pick"/>}
          <Voters room={room} value={i}/>
          {reveal&&<small>{votes} {votes===1?'vote':'votes'}</small>}
        </button>
      })}</div>
    </>}
    {reveal&&<div className="edit-final">{!room.automatic&&<Face player={editor} small/>}
      <span>{room.automatic||!tally.length?found+' of '+tally.length+' spotted the edit':
        found===tally.length?'fooled nobody':<>fooled {tally.length-found} of {tally.length}{!!editor.gain&&<b className="positive"> +{editor.gain.toLocaleString()}</b>}</>}</span>
    </div>}
  </section>
}
