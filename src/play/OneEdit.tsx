import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import {ArrowRight,Check,PencilLine} from 'lucide-react'
import {editText} from '../../shared/editText.mjs'
import {Face,Voters,type Props} from '../players'
import {Hint,useVisibleAction} from './controls'
import {returnCloses} from './returnKey'
import './edit.css'

function Story({template,details,focus,replacement}:{
  template:string;details?:string[];focus?:number;replacement?:string
}){
  return <h1 className="story-line">{template.split(/(\{[012]\})/g).map((part,i)=>{
    if(i%2===0)return part
    const index=Number(part[1])
    if(!details)return <span className="story-gap" key={i} role="img" aria-label={'Blank '+'ABC'[index]}>{'ABC'[index]}</span>
    const accented=focus===index
    return <mark key={i} className={accented?'featured':''}>
      <sup>{'ABC'[index]}</sup>{accented&&replacement?replacement:details[index]}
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
  const replacement=editing&&mine&&invent&&picked!==undefined?editText(value,choices[picked]):undefined
  const ready=picked!==undefined&&(!invent||!!replacement)
  const share=()=>{if(ready&&!busy)action({type:'answer',value:picked,replacement,round:room.round})}
  useLastCall(room,!editing||!mine||answered,share)
  if(editing&&!mine)return <div className="story-wait">
    <span className="kicker">{room.practice?'You’re':editor.name+' is'} changing one detail</span>
    {room.prompt&&<Story template={room.prompt}/>}
    <p className="hint">{room.prompt?'Guess what fits in the blanks. ':''}When the story appears, vote for the false detail.</p>
  </div>
  if(editing) {
    const decoys=room.decoys!
    const preview=ready?(replacement??decoys[picked!]):undefined
    const invalid=!!value&&!replacement
    return <section className="story-edit">
      <span className="kicker">{preview?'Your edit · Read it aloud next':'True story · Change one detail'}</span>
      <Story template={room.prompt} details={choices} focus={picked} replacement={preview}/>
      <div className="edit-options">
        {choices.map((text,i)=><button key={i} aria-pressed={i===picked}
          onClick={()=>saveEdit(String(i))}>
          <span>{'ABC'[i]}</span><s>{text}</s><ArrowRight/><b>{i===picked&&invent?value.trim()||'Your edit':decoys[i]}</b>
        </button>)}
      </div>
      {picked!==undefined&&(invent?<div className="edit-custom">
        <label htmlFor="new-detail">Replace “{choices[picked]}” with</label>
        <input {...returnCloses} id="new-detail" autoFocus maxLength={36} placeholder="Your version" value={value}
          aria-invalid={invalid} aria-describedby={invalid?'edit-error':undefined} onChange={e=>saveEdit(picked+'+'+e.target.value)}/>
        {invalid&&<p id="edit-error" role="status">Use a different word or number.</p>}
        <button className="text-button" onClick={()=>saveEdit(picked+'-'+value)}>Use suggestion</button>
      </div>:<button className="text-button" onClick={()=>saveEdit(picked+'+'+value)}><PencilLine/>Write your own instead</button>)}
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
    <Story template={room.prompt} details={room.original??choices} focus={reveal||mine?room.correct:undefined}/>
    {reveal&&<p className="fact">{room.fact}</p>}
    {host&&!reveal&&!room.practice&&<p className="read-aloud">{room.automatic||!editor.connected?'Read this one out loud together.':editor.name+', read your story out loud.'}</p>}
    {mine&&!reveal?<Hint label={room.automatic?'Taptrum picked a change. The others are voting.':'Read your version out loud. Defend the highlighted detail.'} positive/>:<>
      {!reveal&&<p className="edit-instruction">{answered?'Vote locked in. What gave it away?':'Which part was changed?'}</p>}
      <div className="edit-votes">{choices.map((detail,i)=>{
        const correct=reveal&&i===room.correct
        const picked=room.answer===i
        const votes=tally.filter(v=>v===i).length
        return <button key={i} className={correct?'real-edit':picked?'ballot-picked':''}
          disabled={host||reveal||busy||answered||mine} onClick={()=>action({type:'answer',value:i,round:room.round})}>
          <span>{'ABC'[i]}</span>
          <b>{correct?<><span className="announcer">Edited to </span><s>{detail}</s>
            <strong><span className="announcer">Originally </span>{room.original?.[i]}</strong></>:detail}</b>
          {picked&&<Check aria-label="Your pick"/>}
          <Voters room={room} value={i}/>
          {reveal&&<small>{votes} {votes===1?'vote':'votes'}</small>}
        </button>
      })}</div>
    </>}
    {reveal&&<div className="edit-final">{!room.automatic&&!!tally.length&&<Face player={editor} small/>}
      <span>{!tally.length?'No votes this time':room.automatic?found+' of '+tally.length+' spotted the edit':
        found===tally.length?'fooled nobody':<>fooled {tally.length-found} of {tally.length}{!!editor.gain&&<b className="positive"> +{editor.gain.toLocaleString()}</b>}</>}</span>
    </div>}
  </section>
}
