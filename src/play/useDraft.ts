import {useEffect,useState} from 'react'
import type {Room} from '../protocol'

// Keep a single unfinished entry in this tab, never in the shared room or
// in long-term preferences. Pausing the clock doesn't change the entry.
const storage='taptrum-entry'
// An on-deck writer can type a word before their turn. Keep it across
// the handoff and a reload, but never into their next lap or the vote.
function storyTurn(room:Room){
  if(room.stage!=='compose'||!room.story)return
  const {step,order}=room.story
  return step+Number(order[(step+1)%order.length]===room.me)
}
const entryKey=(room:Room)=>[room.code,room.me,room.gameInstance,room.round,storyTurn(room)??room.stage??room.shop?.pick,room.frame?.step].join('.')+
  (room.replacement?'.replacement':'')
const editing=(room:Room)=>!room.practice&&room.phase==='play'&&room.me!=='host'&&room.players.some(p=>p.id===room.me&&!p.answered)

function read(key:string):string{
  try{
    const saved=JSON.parse(sessionStorage.getItem(storage)??'null')
    if(saved?.key===key&&typeof saved.text==='string'&&saved.text.length<=300)return saved.text
  }catch{}
  return ''
}

export function retireDraft(room?:Room){
  try{
    if(!room||!editing(room)||!read(entryKey(room)))sessionStorage.removeItem(storage)
    if(!room||room.stage!=='sketch'||!editing(room))sessionStorage.removeItem('taptrum-relay-draft')
  }catch{}
}

export function useDraft(room:Room){
  const key=entryKey(room)
  const open=editing(room)
  const [text,setText]=useState(()=>open?read(key):'')
  useEffect(()=>{
    if(!open)return
    try {
      if(text)sessionStorage.setItem(storage,JSON.stringify({key,text}))
      else sessionStorage.removeItem(storage)
    }catch{ /* The current entry still works in memory. */ }
  },[key,text,open])
  // A timer or host can reveal before the player locks in a choice.
  // Keep an unfinished selection out of the results, even without a remount.
  return [room.phase==='play'?text:'',setText] as const
}
