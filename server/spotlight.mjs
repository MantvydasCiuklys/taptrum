import {check} from './validation.mjs'

export function spotlightView(room,seat,reveal){
  const {card,reads}=room
  const {featured,prompt,choices,prediction}=card
  const view={featured,prompt,choices}
  if(reveal||seat.id===featured)view.prediction=prediction
  if(reveal)view.correct=room.players.find(p=>p.id===featured)?.answer
  if(room.phase==='final'&&reads){
    // Record a pair only when both friends predicted each other correctly.
    view.mutual=Object.entries(reads).flatMap(([a,friends])=>
      friends.filter(b=>a<b&&reads[b]?.includes(a)).map(b=>[a,b]))
  }
  return view
}

export function spotlightSubmit(room,player,value,prediction){
  check(Number.isInteger(value)&&value>=0&&value<4,'Choose one answer.')
  if(player.id===room.card.featured){
    const participants=room.players.filter(p=>p.token!==null||p.answer!==undefined)
    check(Number.isInteger(prediction)&&prediction>=0&&prediction<participants.length,'How many friends will match you?')
    room.card.prediction=prediction
  }
}

export function spotlightScore(room){
  const {players,card}=room
  const star=players.find(p=>p.id===card.featured)
  if(star?.answer===undefined)return
  const matches=players.filter(p=>p!==star&&p.answer===star.answer)
  for(const p of matches)p.gain=500
  if(matches.length===card.prediction)star.gain=500
  room.reads??={}
  room.reads[star.id]=matches.map(p=>p.id)
}
