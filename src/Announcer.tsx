import {useEffect,useState} from 'react'
import {hidesStandings,placeOf} from './finale'
import {games} from './games'
import {roleResult,roundLabel} from './play/round'
import type {Room} from './protocol'

// Screen readers can still read the actual heading on request. When it
// holds a secret, automatically announce only what the player should do.
function privateCue(room:Room){
  if(room.phase==='play'&&room.callback?.cue){
    if(room.pausedMs)return 'Game paused.'
    return room.callback.mime?'Your scene is private. Mime only the action in silence.':
      'Your scene is private. Give one sentence without naming the animal or prop.'
  }
  if(room.phase!=='play'||room.pausedMs)return
  switch(room.game){
    case 'callback':return room.callback?.cover?'The clue giver is offline. You can take over.':undefined
    case 'flip':return room.performer===room.me?'You’re guessing. Keep the screen facing out.':undefined
    case 'draw':return room.drawer===room.me&&room.word?'Draw the word on your phone.':undefined
    case 'mime':return room.word?'Act out your card without speaking.':undefined
    case 'describe':
      if(!room.word)return
      return room.referee===room.me?'You’re the referee. Listen for a slip.':'Describe the word on your phone.'
    case 'echo':
      if(!room.word)return
      return room.stage==='write'&&room.answer===undefined?'Write one clue for your secret word.':'Stay quiet while your friends guess.'
    case 'brain':
      if(!room.brain?.word)return
      return room.answer===undefined?'Write two clues for your secret word.':'Stay quiet while your friend guesses.'
    case 'jobs':return room.stage==='pitch'&&room.featured===room.me?'Pitch the secret use on your phone.':undefined
    case 'frame':return room.stage==='sketch'?'Draw your secret title.':undefined
    case 'relay':return room.stage==='sketch'?'Draw the scene on your phone.':'Write a caption on your phone.'
    case 'edit':return room.stage==='edit'&&room.editor===room.me?'Change one detail in the story.':undefined
    case 'bill':{
      const crew=room.bill?.crews.find(team=>team.director===room.me)
      if(room.stage!=='write'||!crew)return
      return crew.ready?'Title sent. Wait for the other director.':'Name your secret poster.'
    }
  }
}

// Rounds change on their own, and a screen reader's place on the page goes
// with the old one. Read out each new step on phones, the way others see it.
export function Announcer({room}:{room:Room}){
  const [text,setText]=useState('')
  const paused=!!room.pausedMs
  const pictureLocked=room.game==='picture'&&room.answer!==undefined
  const callbackRole=room.callback?.cue?'perform':room.callback?.cover?'cover':undefined
  useEffect(()=>{
    // Let the new screen settle, so its heading is there to read.
    const timer=window.setTimeout(()=>{
      const heading=privateCue(room)??document.querySelector<HTMLElement>('main h1')?.innerText.replace(/\s+/g,' ').trim()??''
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
  },[room.gameInstance,room.phase,room.round,room.stage,room.callback?.actor,callbackRole,paused,room.collage?.substitute,pictureLocked])
  return <p className="announcer" role="status">{text}</p>
}
