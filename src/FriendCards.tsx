import {useEffect,useState} from 'react'
import {PenLine,Plus,X} from 'lucide-react'
import {customLimits,friendCardsEach} from '../shared/custom.mjs'
import {Modal,ModalTitle} from './Dialog'
import {examples} from './customData'
import {games} from './games'
import type {Props} from './players'
import './custom.css'

const asks={
  likely:'A question about the people here',
  punchline:'A setup for everyone to finish',
  readroom:'A yes-or-no question',
  dilemma:'Two options, with | between them',
  photo:'Something to find a photo of',
  sync:'A category to think alike about',
}

function read(key:string){
  try{return sessionStorage.getItem(key)??''}catch{return ''}
}

// A guest's own cards for the next game. Only their writer sees them here.
export function FriendCards({room,busy,action}:Props){
  const [open,setOpen]=useState(false)
  const draft='taptrum-friend-card-'+room.code+'-'+room.game
  const [text,setText]=useState(()=>read(draft))
  // The host can start while someone is still typing. Bring it back next time.
  useEffect(()=>{
    try{if(text)sessionStorage.setItem(draft,text);else sessionStorage.removeItem(draft)}catch{ /* Type it again. */ }
  },[draft,text])
  const cards=room.friendCards
  if(!cards)return null
  if(cards.held)return cards.mine.length?<p className="cards-held"><PenLine/>The host picked a pack, so your cards wait for another game.</p>:null
  const game=room.game as keyof typeof asks
  const full=cards.mine.length>=friendCardsEach
  return <>
    <button className="text-button friend-cards" onClick={()=>setOpen(true)}>
      <PenLine/>{cards.mine.length?'Your cards: '+cards.mine.length:'Add your own card'}</button>
    {open&&<Modal className="friend-editor" close={()=>setOpen(false)}>
      <ModalTitle>Add your own card</ModalTitle>
      <p>It can turn up in {games[room.game].title} as a surprise. Nobody is told who wrote it.</p>
      {cards.mine.map(mine=><div className="friend-card" key={mine}>
        <span>{mine}</span>
        <button className="icon" aria-label={'Remove '+mine} disabled={busy} onClick={()=>action({type:'dropCards',text:mine})}><X/></button>
      </div>)}
      {full?<p role="status">That’s all {friendCardsEach}. Remove one to write another.</p>:
        <form onSubmit={e=>{
          e.preventDefault()
          if(text.trim()&&!busy)action({type:'addCard',text},()=>setText(''))
        }}>
          <label className="pack-field">{asks[game]}
            <textarea rows={2} autoComplete="off" maxLength={customLimits[game]} value={text}
              placeholder={examples[game][1].split('\n')[cards.mine.length%2]} onChange={e=>setText(e.target.value.replace(/\n/g,' '))}/>
          </label>
          <button className="primary" disabled={busy||!text.trim()}><Plus/>Add card</button>
        </form>}
    </Modal>}
  </>
}

// The host sees how many are waiting, never what they say.
export function FriendCount({room,busy,action}:Props){
  const [sure,ask]=useState(false)
  const count=room.friendCards?.count
  if(!count)return null
  const cards=count===1?'1 card from a guest':count+' cards from guests'
  return <p className="friend-count"><PenLine/>{room.friendCards!.held?cards+(count===1?' sits':' sit')+' out while you use Custom only':
      count>room.total?cards+', '+room.total+' will be played':cards}
    <button className="text-button" disabled={busy} onBlur={()=>ask(false)}
      onClick={()=>sure?action({type:'dropCards'},()=>ask(false)):ask(true)}>{sure?count===1?'Remove it?':'Remove all?':'Remove'}</button></p>
}
