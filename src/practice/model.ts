import type {Action,Game,Room,Ack} from '../protocol'
import {games} from '../games'

// A rehearsal is local. It never advances a room or draws a live card.
// 'you', 'maya', 'finn', 'jo' are stable IDs, with display names below.
export type Move=Action|{type:'continue'}
export type Frame={patch:Partial<Room>;ack?:Pick<Ack,'correct'|'close'>;gain?:number}
export type Example={
  start:Partial<Room>
  guide:(room:Room)=>string
  // Optional CTA e.g. begin voting for an untimed talking phase
  advance?:(room:Room)=>string|undefined
  // An alternate role or a shortcut should never eclipse the board’s action.
  alternative?:(room:Room)=>string|undefined
  move:(room:Room,move:Move)=>Frame|undefined
}
export type Examples=Partial<Record<Game,Example>>
export function initial(game:Game,example:Example):Room{
  const time=Date.now()
  const players=['You','Maya','Finn','Jo'].map((name,i)=>({
    id:name.toLowerCase(),name,avatar:[8,2,6,9][i],score:0,connected:true,answered:false,gain:0,
  }))
  return {
    practice:true,code:'DEMO',me:'you',players,round:1,total:1,gameInstance:'sample',game,phase:'play',
    serverNow:time,endAt:time+games[game].seconds*1000,extensions:0,topics:[],pace:1,prompt:'',
    queue:[],night:{played:0,games:[],wins:{}},suggestions:[],...example.start,
  }
}
