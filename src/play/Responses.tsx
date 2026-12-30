import {CheckCircle2} from 'lucide-react'
import {Face,type Props} from '../players'
import './responses.css'

export function Responses({room}:Pick<Props,'room'>){
  return <div className="response-list">{room.players.map(player=>
    <div key={player.id} className={player.answered?'done':''}>
      <Face player={player} small/>
      {player.answered?<CheckCircle2 aria-label="Submitted"/>:<i role="img" aria-label="Waiting"/>}
    </div>)}</div>
}
