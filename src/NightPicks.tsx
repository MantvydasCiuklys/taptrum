import {useState} from 'react'
import {Heart} from 'lucide-react'
import {GameArt} from './GameArt'
import {games} from './games'
import {alternatives,connected,durationText,minutes,mixQueue} from './lineups'
import type {Props} from './players'

// Three varied picks for the next game. Requests from players come first, even
// when they arrive while the results are up.
export default function NextPicks({room,action,busy}:Props){
  const [mix]=useState(()=>mixQueue(room,90))
  const count=connected(room)
  const allowed=alternatives(room,[]).filter(id=>games[id].min<=count)
  const asked=room.suggestions.map(s=>s.game)
  // Keep the order steady on reconnects but never offer an unavailable game.
  const picks=[...new Set([...asked,...mix,...allowed])].filter(id=>allowed.includes(id)).slice(0,3)
  if(!picks.length)return null
  return <div className="next-picks" role="group" aria-label="Play next">
    <h2>Play next</h2>
    <div>{picks.map(id=>{
      const votes=room.suggestions.find(s=>s.game===id)?.votes??0
      return <button key={id} disabled={busy} onClick={()=>action({type:'nextGame',game:id})}>
        <GameArt id={id} size="thumb"/><span><b>{games[id].title}</b>
          {votes>0?<small className="wanted"><Heart/>{votes} {votes===1?'vote':'votes'}</small>:<small>{durationText(minutes(id,count))}</small>}
        </span>
      </button>
    })}</div>
  </div>
}
