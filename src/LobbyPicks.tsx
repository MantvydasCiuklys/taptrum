import {useState} from 'react'
import {Check,Heart} from 'lucide-react'
import {roomAllows} from '../shared/family.mjs'
import {games,gameIds} from './games'
import {hiddenGames} from './filters'
import {GameArt} from './GameArt'
import {NightButton} from './Night'
import type {Props} from './players'
import type {Game} from './protocol'

// Give friends the same three starting choices. Change them between
// rooms, but never reorder the buttons under a finger when a vote arrives.
const starters:Game[][]=[
  ['quiz','picture','estimate','atlas','timeline','lens'],
  ['draw','potato','flip','auction','story','frame'],
  ['imposter','likely','brain','dilemma','identity','receipt'],
]

export function LobbyPicks(props:Props){
  const {room,action,busy}=props
  const [hidden]=useState(hiddenGames)
  const {nomination}=room
  const allowed=(id:Game)=>gameIds.includes(id)&&roomAllows(room,id)&&!hidden.includes(id)&&
    !room.skipped?.includes(id)&&!room.queue.includes(id)
  const choices=starters.flatMap((set,i)=>{
    const pool=set.filter(allowed)
    return pool.length?[pool[room.code.charCodeAt(i)%pool.length]]:[]
  })
  if(nomination&&!choices.includes(nomination))choices[Math.min(2,choices.length)]=nomination
  return <section className="lobby-picks">
    <div className="lobby-pick-title">
      <h2>Suggest a game</h2>
      <NightButton {...props} browse/>
    </div>
    <div className="lobby-pick-cards">
      {choices.map(id=>{
        const game=games[id]
        const mine=nomination===id
        const votes=room.suggestions.find(p=>p.game===id)?.votes??0
        return <button key={id} type="button" aria-pressed={mine} aria-disabled={busy}
          aria-label={game.title+', '+game.min+' or more players'+(votes?', '+votes+(votes===1?' vote':' votes'):'')}
          onClick={()=>{if(!busy)action({type:'nominate',game:mine?null:id})}}>
          <GameArt id={id} size="thumb"/>
          {!!votes&&<span className="lobby-votes">{mine?<Check/>:<Heart/>}{votes}</span>}
          <strong>{game.title}</strong>
          <small>{game.min}+ players</small>
        </button>
      })}
    </div>
    <p role="status">{nomination?<>You picked <b>{games[nomination].title}</b>. Tap again to undo.</>:
      choices.length?'Tap a game to send your pick to the host.':'See all games to suggest one to the host.'}</p>
  </section>
}
