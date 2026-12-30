import {games,isTeam} from './games'
import type {Room} from './protocol'
import {restore,store} from './preferences'
import * as sound from './sound'

// These boards show live positions or running totals all the way through,
// so there is nothing left to hold back in the last round.
const open=new Set(['flip','wake','shop','relay','cross','bill'])

// The last round's results show what everyone just earned but not who won.
// The final screen does that, so the ending isn't given away a tap early.
export function hidesStandings(room:Room){
  return room.phase==='reveal'&&!room.practice&&room.round===room.total&&room.total>1&&
    room.players.length>2&&!!games[room.game].seconds&&!isTeam(room.game)&&!open.has(room.game)
}

const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches

// Final scores appear from last place up. Returns the wait before each row
// and before the winner's name, in seconds.
export function finale(scores:number[]){
  const suspense=scores.length>2&&new Set(scores).size>1&&!reduced()
  const step=suspense?Math.min(.28,1.9/(scores.length-1)):0
  return {step,winner:suspense?.35+step*(scores.length-1):0}
}

// Hold the closing chime until the winner's name lands.
export function playFinal(room:Room){
  if(room.tiebreak){
    const {stage}=room.tiebreak
    sound.play(stage==='done'?'final':stage==='answer'?'ready':'reveal')
    return
  }
  const scored=!isTeam(room.game)&&room.game!=='relay'&&room.game!=='cross'&&room.game!=='bill'
  const wait=scored?finale(standing(room).map(p=>p.score)).winner:0
  if(wait)setTimeout(()=>sound.play('final'),wait*1000)
  else sound.play('final')
}

// With two players these games pay both people for the same moments, at 250
// points each, so a shared count says more than a certain tie.
export function pairResult(room:Room){
  if(room.players.length!==2)return
  const count=room.players[0].score/250
  if(!count||room.players[1].score!==room.players[0].score)return
  if(room.game==='sync')return 'You matched '+(count===1?'once':count===2?'twice':count+' times')
  if(room.game==='mime'||room.game==='describe')return 'You solved '+count+(count===1?' card':' cards')+' together'
}

// The top three and their places, best first. Without a clear top three, such
// as when third place is shared, a plain list is fairer.
export function podium(room:Room){
  if(room.tiebreak?.stage==='done')return
  const ranking=standing(room).sort((a,b)=>b.score-a.score)
  if(room.teams||ranking.length<3||!ranking[0].score||ranking[0].score===ranking[2].score||ranking[2].score===ranking[3]?.score)return
  return ranking.slice(0,3).map(player=>({player,place:1+ranking.filter(p=>p.score>player.score).length}))
}

// "2nd place" on a player's own phone, once somebody has pulled ahead.
export function placeOf(room:Room,id:string){
  const players=room.phase==='final'?standing(room):room.players
  const scores=players.map(p=>p.score)
  const mine=players.find(p=>p.id===id)?.score
  const leaders=room.phase==='final'&&room.tiebreak?.stage==='done'?room.tiebreak.leaders:undefined
  if(mine===undefined||(!leaders&&new Set(scores).size<2))return
  const won=leaders?.includes(id)
  const place=1+players.filter(p=>p.score>mine||(p.score===mine&&!won&&leaders?.includes(p.id))).length
  const suffix=place>3?'th':['st','nd','rd'][place-1]
  const tied=players.filter(p=>p.score===mine&&leaders?.includes(p.id)===won).length>1
  return tied?'Tied '+place+suffix:place+suffix+' place'
}

export function standing(room:Room){
  return room.players.filter(p=>room.finishers?room.finishers.includes(p.id):!p.left)
}

type Best={score:number;instance:string;before?:number}
// Nobody to beat but yourself. A phone keeps its owner's best for each game
// and length. Reloading the final screen compares with the same old best.
export function soloResult(room:Room){
  if(room.players.length!==1)return
  const {id,score}=room.players[0]
  if(room.me!==id||!score)return {score}
  const key=room.game+'-'+room.total
  const bests=restore<Record<string,Best>>('solo-bests',{})
  const saved=bests[key]
  const instance=room.gameInstance??''
  const before=saved?.instance===instance?saved.before:saved?.score
  if(saved?.instance!==instance&&score>(before??0))store('solo-bests',{...bests,[key]:{score,instance,before}})
  return {score,before,record:score>(before??0)}
}
