import {ArrowLeft,ArrowRight} from 'lucide-react'
import {GameArt} from './GameArt'
import {games,resultHeading,rulesFor,scoringFor} from './games'
import type {Props} from './players'
import './briefing.css'

// Everyone reads the rules on their own screen before the first clock
// starts. The host decides when the group is ready.
export function Briefing({room,busy,action,returnLobby}:Props&{returnLobby:()=>void}){
  const host=room.me==='host'
  const control=host||room.me===room.remote
  return <main className={'room match briefing '+(host?'host':'player')}>
    <GameArt id={room.game} priority/>
    <span className="kicker">How to play</span>
    <h1>{games[room.game].title}</h1>
    <p>{rulesFor(room.game,room.closeWords)}</p>
    <h2>{resultHeading(room.game)}</h2>
    <p>{scoringFor(room.game,room.accuracyOnly)}</p>
    {control?<div className="host-action">
      <button className="text-button" onClick={returnLobby}><ArrowLeft/>Back to lobby</button>
      <button className="primary" disabled={busy} onClick={()=>action({type:'begin'})}>Everyone’s ready<ArrowRight/></button>
    </div>:<p className="phone-hint">The clock starts when the host is ready.</p>}
  </main>
}
