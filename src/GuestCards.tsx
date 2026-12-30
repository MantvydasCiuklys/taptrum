import {useState} from 'react'
import {Check,Layers3,Plus,Trash2} from 'lucide-react'
import {guestCardLimit,guestLength,promptKey} from '../shared/guestCards.mjs'
import {cleanText} from '../shared/input.mjs'
import {Modal,ModalTitle} from './Dialog'
import type {Props} from './players'
import './guest-cards.css'

const examples={
  draw:['Roller skates','A sleepy moon','Volcano'],
  mime:['Flying a kite','Slicing an onion','Stuck in a sleeping bag'],
  flip:['Air guitar','Jellyfish','Magician'],
}

function EditPrompts({room,busy,action,close}:Props&{close:()=>void}){
  const {revision,mine=[]}=room.guestCards!
  const [draft,update]=useState(()=>Array.from({length:guestCardLimit},(_,i)=>mine[i]??''))
  const limit=guestLength(room.game)
  const placeholders=examples[room.game as keyof typeof examples]
  const words=draft.map(word=>cleanText(word,limit)).filter(Boolean)
  const invalid=draft.some(word=>word.trim()&&!promptKey(cleanText(word,limit)))
  const duplicate=new Set(words.map(promptKey)).size!==words.length
  const unchanged=JSON.stringify(words)===JSON.stringify(mine)
  const hint=invalid?'Use a short phrase with a letter or number.':duplicate?'Give each card a different prompt.':''
  function submit(){
    if(busy||unchanged||hint)return
    action({type:'guestCards',revision,words},close)
  }
  return <Modal pinned close={close} className="edit-prompts">
    <ModalTitle>Your secret cards</ModalTitle>
    <form onSubmit={event=>{event.preventDefault();submit()}}>
      <p>{room.game==='draw'?'Suggest things to draw.':room.game==='mime'?'Suggest actions to mime.':'Suggest words for a friend to guess.'} Leave any card blank to skip it.</p>
      <div className="prompt-inputs">
        {draft.map((text,i)=><label key={i}>
          <span>Card {i+1}</span>
          <input maxLength={limit} autoComplete="off" placeholder={placeholders[i]} value={text}
            onChange={event=>update(draft.map((word,j)=>i===j?event.target.value:word))}/>
        </label>)}
      </div>
      <p>Only you can see these until play. Cards appear without your name and clear when the game ends or changes.</p>
      {hint&&<p role="alert">{hint}</p>}
      <div className="dialog-actions">
        <button type="button" className="secondary" onClick={close}>Cancel</button>
        <button type="submit" className="primary" disabled={busy||unchanged||!!hint}>
          {!words.length&&mine.length?<><Trash2/>Remove cards</>:mine.length?<><Check/>Save changes</>:<>Send cards</>}
        </button>
      </div>
    </form>
  </Modal>
}

export default function GuestCards(props:Props){
  const [open,show]=useState(false)
  const cards=props.room.guestCards
  if(!cards||props.room.family)return null
  const {count,mine}=cards
  return <section className="guest-stack">
    <Layers3/>
    <div><strong>Guest cards</strong><span role="status">{count?count+' submitted':'Open for ideas'}</span></div>
    {mine&&<button className="secondary" disabled={props.busy} aria-haspopup="dialog" onClick={()=>show(true)}>
      {mine.length?<><Check/>Edit yours ({mine.length})</>:<><Plus/>Add yours</>}
    </button>}
    {open&&mine&&<EditPrompts {...props} close={()=>show(false)}/>}
  </section>
}
