import {lazy,Suspense,useMemo,useState} from 'react'
import {ChevronDown} from 'lucide-react'
import {GameArt} from './GameArt'
import {games,isTeam} from './games'
import {groupSearch,type PastNight} from './groups'
import {GroupSearch} from './GroupSearch'
import {familyRooms} from './preferences'
import type {ReplayPlan} from './LineupSharing'

const HistoryLineup=lazy(()=>import('./LineupSharing').then(module=>({default:module.HistoryLineup})))
const day=new Intl.DateTimeFormat(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'})
const time=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'})
const list=new Intl.ListFormat(undefined)
const page=6
type Options={family:boolean;replay?:ReplayPlan}

function Entry({night,family,replay}:Options&{night:PastNight}){
  const [open,expand]=useState(false)
  const most=night.people[0]?.wins??0
  const best=night.people.filter(p=>most>0&&p.wins===most).map(p=>p.name)
  const first=night.games[0]?.game
  return <details onToggle={e=>expand(e.currentTarget.open)}>
    <summary>
      {first&&Object.hasOwn(games,first)&&<GameArt id={first} size="thumb"/>}
      <span><b>{day.format(night.startedAt)}</b>
        <small>{time.format(night.startedAt)} · {night.games.length} {night.games.length===1?'game':'games'} · {night.people.length} {night.people.length===1?'player':'players'}</small>
        <small>{best.length>3?best.length+' tied for the most wins':best.length?list.format(best)+' won the most':'No wins'}</small></span>
      <ChevronDown/>
    </summary>
    {open&&<>
      <p>Played together · {list.format(night.people.map(p=>p.name))}</p>
      <div className="night-history">{night.games.map(({game,winners},i)=>Object.hasOwn(games,game)?<div key={i}>
        <GameArt id={game} size="thumb"/><strong>{games[game].title}</strong>
        <span>{isTeam(game)?'Team game':game==='relay'?'Gallery':winners.length?winners.join(', '):'No recorded win'}</span>
      </div>:<div key={i}>Game unavailable</div>)}</div>
      <Suspense fallback={null}>
        <HistoryLineup ids={night.games.map(entry=>entry.game)} family={family} replay={replay}/>
      </Suspense>
    </>}
  </details>
}

export function PastNights({nights,family=familyRooms(),replay}:{nights:PastNight[];family?:boolean;replay?:ReplayPlan}){
  const [query,type]=useState('')
  const [limit,show]=useState(page)
  const term=groupSearch(query)
  const matches=useMemo(()=>!term?nights:nights.filter(night=>[
    day.format(night.startedAt),
    ...night.people.map(person=>person.name),
    ...night.games.map(({game})=>games[game]?.title??''),
  ].some(field=>groupSearch(field).includes(term))),[nights,term])
  if(!nights.length)return null
  const search=(next:string)=>{type(next);show(page)}
  return <section className="past-nights" aria-label="Past nights">
    <h3>Recent nights <span aria-live="polite">{term?matches.length+' of ':''}{nights.length}</span></h3>
    {(nights.length>page||query)&&<GroupSearch query={query} change={search} nights/>}
    {matches.slice(0,limit).map(night=><Entry key={night.id} night={night} family={family} replay={replay}/>)}
    {!matches.length&&<p role="status">No matching nights. Try a game title or player name.</p>}
    {matches.length>limit&&<button className="text-button all-people" onClick={()=>show(limit+page)}>More nights<ChevronDown/></button>}
  </section>
}
