import {useEffect,useState} from 'react'
import {hidesStandings,placeOf} from './finale'
import {games} from './games'
import {roleResult,roundLabel} from './play/round'
import type {Room} from './protocol'

// Rounds change on their own, and a screen reader's place on the page goes
// with the old one. Read out each new step on phones, the way others see it.
export function Announcer({room}:{room:Room}){
  const [text,setText]=useState('')
  const paused=!!room.pausedMs
  const pictureLocked=room.game==='picture'&&room.answer!==undefined
  useEffect(()=>{
    // Let the new screen settle, so its heading is there to read.
    const timer=window.setTimeout(()=>{
      const heading=document.querySelector<HTMLElement>('main h1')?.innerText.replace(/\s+/g,' ').trim()??''
      const directions=room.game==='picture'&&room.phase==='play'&&!paused?
        document.querySelector<HTMLElement>('main .picture-hold .picture-directions p')?.innerText:undefined
      const gain=room.players.find(p=>p.id===room.me)?.gain??0
      const scored=room.players.some(p=>p.score>0)&&room.players.some(p=>p.id===room.me)
      // Tall Tales already announces a passed turn in its heading.
      const result=room.tale?.passed&&heading?undefined:
        gain>0?'+'+gain.toLocaleString()+' points':roleResult(room)??(scored&&'No points for you this round')
      const place=hidesStandings(room)?undefined:placeOf(room,room.me)
      const answer=room.correct===undefined?undefined:
        room.game==='quiz'?room.choices?.[room.correct]:
        room.game==='estimate'?room.correct.toLocaleString()+' '+(room.unit??''):undefined
      const parts=
        room.phase==='intro'?[heading,'Read the rules']:
        room.phase==='final'?['Final scores',heading]:
        room.phase==='reveal'?['Results',heading,answer&&'The answer is '+answer,result,place]:
        paused?[heading]:[games[room.game].title,roundLabel(room),heading,directions]
      setText(parts.filter(Boolean).map(part=>/[.!?…]$/.test(String(part))?part:part+'.').join(' '))
    },400)
    return ()=>window.clearTimeout(timer)
  },[room.gameInstance,room.phase,room.round,room.stage,paused,room.collage?.substitute,pictureLocked])
  return <p className="announcer" role="status">{text}</p>
}
