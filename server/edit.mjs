import {randomInt,take} from './deal.mjs'
import {check,cleanText} from './validation.mjs'

export function editDeal(room) {
  const [story]=take(room,1)
  return {...story,editor:room.order[room.round-1],stage:'edit'}
}

export function editView(room,seat,reveal){
  const {editor,template,fills,decoys,swapped,modified,stage,auto,fact}=room.card
  const editing=stage==='edit'
  if(editing&&seat.id!==editor)return {editor}
  const view={editor,prompt:template,choices:editing?fills:modified}
  if(editing)view.decoys=decoys
  if(!editing&&auto)view.automatic=true
  if(!editing&&(reveal||seat.id===editor))view.correct=swapped
  if(reveal)Object.assign(view,{original:fills,fact})
  return view
}

export function editSubmit({card},player,value,replacement) {
  check(Number.isInteger(value)&&value>=0&&value<3,'Choose one detail.')
  if(card.stage==='edit'){
    check(player.id===card.editor,'The storyteller is choosing an edit.')
    if(replacement!==undefined){
      const text=cleanText(replacement,36)
      const plain=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
      check(plain(text)&&plain(text)!==plain(card.fills[value]),'Write a different detail, up to 36 characters.')
      card.alternative=text
    }
  }else check(player.id!==card.editor,'Leave the vote to the others.')
}

export function publishEdit(room){
  const {card,players}=room
  const selected=players.find(p=>p.id===card.editor)?.answer
  const index=selected??randomInt(3)
  card.modified=card.fills.map((text,i)=>index===i?card.alternative??card.decoys[i]:text)
  card.swapped=index
  card.auto=selected===undefined
  card.stage='dispute'
}

export function editScore({card,players}) {
  const storyteller=players.find(p=>p.id===card.editor)
  for(const p of players){
    if(p===storyteller||p.answer===undefined)continue
    if(p.answer===card.swapped)p.gain=500
    else if(!card.auto)storyteller.gain+=500
  }
}
