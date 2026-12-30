import {ArrowRight,Trophy} from 'lucide-react'
import {Tonight} from './Night'
import type {Room} from './protocol'
import './farewell.css'

// The last thing people see once the host closes the room: how the night went.
export default function Farewell({room,close}:{room:Room;close:()=>void}){
  const {wins,played}=room.night
  const most=Math.max(0,...Object.values(wins))
  const leaders=room.players.filter(p=>!p.left&&most>0&&wins[p.id]===most)
  const host=room.me==='host'
  const mine=!host&&leaders.some(p=>p.id===room.me)
  const title=played>1&&leaders.length===1?mine?'You won the night!':leaders[0].name+' won the night!':
    played>1&&mine?'You shared the crown!':host?'That was a good night':'Thanks for playing!'
  const count=played+(played===1?' game':' games')
  return <main className="farewell night">
    <span className="farewell-badge"><Trophy/></span>
    <h1 role="status">{title}</h1>
    <p className="farewell-note">{host?'You played '+count+' together.':'The host ended the room after '+count+'.'}</p>
    <Tonight room={room} ended/>
    <button className="primary farewell-done" onClick={close}>See all games<ArrowRight/></button>
  </main>
}
