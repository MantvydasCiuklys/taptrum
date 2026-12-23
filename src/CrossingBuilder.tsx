import {useState} from 'react'
import {paceOptions,secondsFor} from '../shared/timing.mjs'
import {Modal,ModalTitle} from './Dialog'
import type {Props} from './players'

const demo={letters:['A','B','C'],categories:['Animals','Food','Places']}
const slots=[0,1,2]

export default function CrossingBuilder({room,action,busy,close}:Props&{close:()=>void}){
  const [pace,speed]=useState(room.pace)
  const [custom,select]=useState(!!room.wordGrid)
  const [draft,change]=useState(room.wordGrid??demo)
  const now=JSON.stringify([pace,custom,custom&&draft])
  const [before]=useState(now)
  const [leaving,leave]=useState(false)
  const letters=draft.letters.map(l=>l.trim().normalize('NFC').toUpperCase())
  const categories=draft.categories.map(t=>t.trim().normalize('NFC'))
  const message=letters.some(l=>!/^\p{L}\p{M}*$/u.test(l))?'Use a single letter for each column.':
    new Set(letters).size<3?'Pick three different letters.':
    categories.some(t=>!t)?'Give each row a category.':
    new Set(categories.map(t=>t.toLowerCase())).size<3?'Use three different categories.':''
  const format=(stage?:string)=>secondsFor('cross',pace,stage)+'s'
  const apply=()=>action({type:'configure',pace,wordGrid:custom?{letters,categories}:null},close)
  const unfinished=custom&&!!message
  if(leaving)return <Modal close={()=>leave(false)} className="setup-leave">
    <ModalTitle>{unfinished?'Leave without your grid?':'Apply your changes?'}</ModalTitle>
    <p>{unfinished?'Your grid isn’t finished. '+message:'The new settings aren’t in the game yet.'}</p>
    <div className="dialog-actions">
      <button className="secondary" onClick={close}>Discard</button>
      {unfinished?<button className="primary" onClick={()=>leave(false)}>Keep editing</button>:
        <button className="primary" disabled={busy} onClick={apply}>Apply</button>}
    </div>
  </Modal>
  return <Modal pinned close={()=>now===before?close():leave(true)} className="setup crossing-editor">
    <ModalTitle>Word Crossing</ModalTitle>
    <fieldset>
      <legend>Choose a grid</legend>
      <div className="segmented">
        <button aria-pressed={!custom} onClick={()=>select(false)}>Random</button>
        <button aria-pressed={custom} onClick={()=>select(true)}>Make your own</button>
      </div>
      {custom?<div className="cross-editor-fields">
        <p>Set three letters and three categories. Use any language your group knows.</p>
        <label id="grid-letter-label">Column letters</label>
        <div role="group" aria-labelledby="grid-letter-label">{slots.map(i=>
          <input key={i} aria-label={'Letter '+(i+1)} value={draft.letters[i]} maxLength={5}
            autoComplete="off" autoCapitalize="characters" spellCheck={false} onFocus={e=>e.target.select()}
            onChange={e=>change({...draft,letters:draft.letters.map((l,j)=>i===j?e.target.value:l)})}/>
        )}</div>
        <label id="grid-row-label">Row categories</label>
        <div role="group" aria-labelledby="grid-row-label">{slots.map(i=>
          <input key={i} aria-label={'Category '+(i+1)} dir="auto" value={draft.categories[i]} maxLength={24}
            autoComplete="off" onFocus={e=>e.target.select()}
            onChange={e=>change({...draft,categories:draft.categories.map((t,j)=>i===j?e.target.value:t)})}/>
        )}</div>
        <p aria-live="polite">{message||'Check that each category has answers for all three letters.'}</p>
      </div>:<p>Get a new grid of letters and English categories each game.</p>}
    </fieldset>
    <fieldset>
      <legend>Time to choose a square</legend>
      <div className="segmented timer-options">
        {paceOptions.map(({label,value})=><button key={value} aria-pressed={pace===value} onClick={()=>speed(value)}>
          {secondsFor('cross',value)}s<span>{label}</span>
        </button>)}
      </div>
      <p>Once a square is picked, there’s {format('judge')} to say and check a word.</p>
    </fieldset>
    <div className="setup-actions">
      <button className="text-button" onClick={()=>{select(false);change(demo);speed(1)}}>Reset</button>
      <button className="primary" disabled={busy||unfinished}
        onClick={apply}>Apply settings</button>
    </div>
  </Modal>
}
