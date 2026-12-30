import { useLayoutEffect, useRef, useState } from 'react'
import { CheckCircle2, Send, Smartphone } from 'lucide-react'
import type { Props } from '../players'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import * as sound from '../sound'

// A tap near the top of a long board can enable an unseen button below it.
// Scroll by the smallest amount needed, keeping focus on the chosen item.
export function useVisibleAction<T extends HTMLElement>(active:boolean){
  const control=useRef<T>(null)
  useLayoutEffect(()=>{
    if(active&&control.current?.closest('main.match.player')){
      control.current.scrollIntoView({block:'nearest'})
    }
  },[active])
  return control
}

export function Prompt({title,caption}:{title:string;caption?:string}){
  return <div className="question">
    {caption&&<strong className="kicker">{caption}</strong>}
    <h1>{title}</h1>
  </div>
}

export function Hint({label,positive}:{label:string;positive?:boolean}){
  return <div className={'hint'+(positive?' positive':'')} role="status">{positive?<CheckCircle2/>:/\bon your phones?\b/.test(label)&&<Smartphone/>}<span>{label}</span></div>
}

export function GuessForm({room,busy,action,names=false,concealed=false}:Props & {names?:boolean;concealed?:boolean}){
  const [guess,setGuess]=useDraft(room)
  const [rejected,setRejected]=useState('')
  const [hint,setHint]=useState<'close'|'shown'|'part'|''>('')
  const field=useRef<HTMLInputElement>(null)
  const solved=room.players.find(p=>p.id===room.me)?.answered
  // Keep the guess and its feedback together when the keyboard opens or
  // changes height. Scrolling by hand to see a drawing must still work.
  useLayoutEffect(()=>{
    const input=field.current
    if(!input||solved||room.practice)return
    const viewport=window.visualViewport??window
    function showEntry(){
      if(document.activeElement===input)input?.closest('.guess-entry')?.scrollIntoView({block:'nearest'})
    }
    showEntry()
    input.addEventListener('focus',showEntry)
    viewport.addEventListener('resize',showEntry)
    return ()=>{
      input.removeEventListener('focus',showEntry)
      viewport.removeEventListener('resize',showEntry)
    }
  },[room.practice,solved,rejected,concealed])
  function send(){
    const answer=guess.trim()
    if(!answer||busy||solved||names&&!/[\p{L}\p{N}]/u.test(answer))return
    action({type:'answer',round:room.round,value:answer},ack=>{
      if(ack.correct) sound.play('correct')
      else {
        sound.play(ack.close||ack.part?'ready':'wrong')
        setRejected(answer)
        setHint(ack.close?'close':ack.shown?'shown':ack.part?'part':'')
      }
      if(!ack.close&&!ack.part)setGuess(value=>value.trim()===answer?'':value)
    })
  }
  useLastCall(room,!!solved,send)
  // Keep a draft and its last-call submission active without leaving an
  // input or a spoken hint in the document while a phone is covered.
  if(concealed)return null
  if(solved)return <Hint label={(names&&room.first===room.me?'You got it first!':'You got it!')+(names?' You’re '+room.identities?.[room.me]+'.':'')} positive/>
  return <div className="guess-entry">
    <form className="guess" onSubmit={e=>{
      e.preventDefault()
      send()
      field.current?.focus()
    }}>
      <input ref={field} maxLength={60} placeholder={names?'Guess your identity':'Type your guess'} aria-label="Your guess"
        autoComplete="off" autoCorrect="off" enterKeyHint="send" value={guess} onChange={e=>{
          setGuess(e.target.value)
          if(rejected)setRejected('')
        }}/>
      <button className="primary" aria-label="Submit guess" disabled={busy||!guess.trim()||(names&&!/[\p{L}\p{N}]/u.test(guess))}><Send/></button>
    </form>
    {rejected&&<p className={'try-again'+(hint==='close'||hint==='part'?' close-name':'')}>
      {names&&hint!=='close'&&hint!=='part'&&<>“<bdi>{rejected}</bdi>” · </>}
      <span role="status">{hint==='close'?'Very close. Check the spelling and try again.':
        hint==='part'?'That’s part of the name. Type all of it.':
        hint==='shown'?'You’re close! Try the full name.':
        names?'Not quite. Try again.':'“'+rejected+'” isn’t it. Try again.'}</span>
    </p>}
  </div>
}
