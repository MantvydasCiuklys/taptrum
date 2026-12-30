import {ChevronDown} from 'lucide-react'
import {GameArt} from './GameArt'
import {games,isTeam} from './games'
import type {PastNight} from './groups'
import {familyRooms} from './preferences'
import {HistoryLineup} from './LineupSharing'

const day=new Intl.DateTimeFormat(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'})
const list=new Intl.ListFormat(undefined)

export function PastNights({nights,family=familyRooms()}:{nights:PastNight[];family?:boolean}){
  if(!nights.length)return null
  return <section className="past-nights">
    <h3>Nights</h3>
    {nights.map(night=>{
      const most=night.people[0]?.wins??0
      // A long list of names says less than the size of the tie.
      const best=night.people.filter(p=>most>0&&p.wins===most).map(p=>p.name)
      return <details key={night.id}>
        <summary><span><b>{day.format(night.startedAt)}</b>
          <small>{best.length>3?best.length+' tied for the most wins':best.length?list.format(best)+' won the most':'No wins'} · {night.games.length} {night.games.length===1?'game':'games'}</small></span><ChevronDown/></summary>
        <p>Played: {list.format(night.people.map(p=>p.name))}</p>
        <div className="night-history">{night.games.map(({game,winners},i)=>games[game]&&<div key={i}>
          <GameArt id={game} size="thumb"/><strong>{games[game].title}</strong>
          <span>{isTeam(game)?'Team game':game==='relay'?'Gallery':winners.length?winners.join(', '):'No winner'}</span>
        </div>)}</div>
        <HistoryLineup ids={night.games.map(entry=>entry.game)} family={family}/>
      </details>
    })}
  </section>
}
