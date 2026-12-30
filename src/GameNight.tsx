import {useState} from 'react'
import {ArrowLeftRight, Award, Brain, Drama, Glasses, Laugh, Palette, Pause, Play, RotateCcw, Shuffle, Star, TrendingUp, Trophy, Users} from 'lucide-react'
import type {Action,Room,TournamentReason} from './protocol'
import type {Props} from './players'
import './game-night.css'

const teams=['Gold','Blue']
const noPoint:Record<TournamentReason,string>={
  missing:'Both teams need a player in this game.',
  group:'This is a group game. The tournament score stays the same.',
  shared:'One-phone games sit outside the tournament.',
  split:'This lineup needs separate crews. Balance the teams in the lobby to score this game.',
  zero:'Neither team scored. No tournament point this time.',
}

function crewLabel(room:Room){
  if(room.game==='bill')return 'Gold plays as Dawn. Blue plays as Dusk.'
  if(room.game==='cross')return 'Gold plays as Coral. Blue stays Blue.'
  return 'Your tournament teams play the relay together.'
}

function Score({room}:{room:Room}){
  const {wins,active}=room.night.tournament!
  const mine=room.night.tournament!.teams.findIndex(ids=>ids.includes(room.me))
  return <div className="cup-score">
    {teams.map((name,i)=><div key={name}>
      <span>{name}{mine===i&&active&&<small>My team</small>}</span>
      <strong>{wins[i]}</strong>
    </div>)}
  </div>
}

export function TournamentBanner({room}:{room:Room}){
  const cup=room.night?.tournament
  if(!cup?.active)return null
  const side=cup.teams.findIndex(ids=>ids.includes(room.me))
  const label=side<0?'Team tournament':'You’re on '+teams[side]
  return <section className="cup-banner">
    <div><Users/><b>{label}</b><span>Gold {cup.wins[0]}</span><span>Blue {cup.wins[1]}</span></div>
    {cup.reason?<p>{noPoint[cup.reason]}</p>:cup.crews?<p>{crewLabel(room)}</p>:null}
  </section>
}

export function TournamentPanel({room,action,busy}:Props){
  const cup=room.night.tournament
  const control=!room.display&&(room.me==='host'||room.me===room.remote)&&room.phase==='lobby'
  const [reset,ask]=useState(false)
  function change(request:Extract<Action,{type:'tournament'}>['request'],id?:string) {
    action({type:'tournament',request,id,revision:cup?.revision??0},()=>ask(false))
  }
  const rules=<p>Keep the same two teams across games. The higher average score earns one win. Tied teams each earn one if both scored. Group games sit out.</p>
  return <div className="standings cup-settings">
    <h3>Team tournament</h3>
    {rules}
    {!cup?<>
      <p>New arrivals join the smaller side. Change teams between games.</p>
      {control?<button className="primary" disabled={busy} onClick={()=>change('start')}><Users/>Start tournament</button>:
        <p>The host can start a tournament in the lobby.</p>}
    </>:<>
      <Score room={room}/>
      <p role="status">{cup.active?cup.games+' '+(cup.games===1?'game':'games')+' counted.':'Tournament paused. Your teams and scores are saved.'} {cup.active&&cup.reason?noPoint[cup.reason]:cup.crews?crewLabel(room):''}</p>
      {control&&<div className="cup-actions">
        <button className="secondary small" disabled={busy||room.players.length<2} onClick={()=>change('shuffle')}><Shuffle/>Shuffle</button>
        <button className="secondary small" disabled={busy} onClick={()=>change(cup.active?'pause':'resume')}>
          {cup.active?<><Pause/>Pause</>:<><Play/>Resume</>}
        </button>
      </div>}
      {control&&<p>Tap a name to move that player. Upcoming games use the new teams.</p>}
      <div className="cup-sides">
        {cup.teams.map((ids,i)=><section key={i}>
          <h4>{teams[i]} · {ids.length}</h4>
          {ids.map(id=>{
            const p=room.players.find(player=>player.id===id)!
            const name=<span>{p.name}{p.id===room.me?' (you)':''}{p.resting?' · Sitting out':!p.connected?' · Offline':''}</span>
            return control?<button key={id} className="secondary" disabled={busy}
              aria-label={'Move '+p.name+' to '+teams[1-i]} onClick={()=>change('move',id)}>{name}<ArrowLeftRight/></button>:
              <div key={id}>{name}</div>
          })}
          {!ids.length&&<p>Waiting for players</p>}
        </section>)}
      </div>
      {control&&cup.games>0&&(reset?<div className="cup-reset">
        <p>Both teams start again at zero. Individual wins and awards stay.</p>
        <div className="cup-actions">
          <button className="secondary small" disabled={busy} onClick={()=>ask(false)}>Cancel</button>
          <button className="primary small" disabled={busy} onClick={()=>change('reset')}>Reset scores</button>
        </div>
      </div>:<button className="text-button" onClick={()=>ask(true)}><RotateCcw/>Reset tournament scores</button>)}
    </>}
  </div>
}

export function TournamentResult({room}:{room:Room}){
  const cup=room.night.tournament
  if(!cup?.active)return null
  const result=cup.last?.number===room.night.played?cup.last:undefined
  const counted=result&&'winner' in result?result:undefined
  const line=counted?counted.winner<0?'Both teams earn a win':teams[counted.winner]+' earns a win':'Team tournament'
  return <section className="cup-result">
    <h3><Trophy/>{line}</h3>
    {result&&('reason' in result?<p>{noPoint[result.reason]}</p>:
      <p>{result.crews?crewLabel(room)+' ':'Average scores · '}
        {teams.map((name,i)=>name+' '+(result.totals[i]/result.counts[i]).toLocaleString(undefined,{maximumFractionDigits:2})).join(' · ')}
      </p>)}
    <Score room={room}/>
    <small>Tournament wins across {cup.games} {cup.games===1?'game':'games'}</small>
  </section>
}

const awardTypes={
  wins:[Trophy,'Most wins','game won','games won'],
  funny:[Laugh,'Funniest','vote for a reply','votes for replies'],
  comeback:[TrendingUp,'Biggest comeback','place gained to reach first','places gained to reach first'],
  detective:[Glasses,'Detective','imposter identified','imposters identified'],
  trivia:[Brain,'Quiz master','correct answer','correct answers'],
  artist:[Palette,'Best illustrator','correct guess on a sketch','correct guesses on sketches'],
  identity:[Drama,'Identity expert','identity solved','identities solved'],
  flip:[Star,'Fast thinker','Flip It card solved','Flip It cards solved'],
} as const

export function Awards({room}:{room:Room}){
  const awards=room.night.awards
  if(!awards?.length)return null
  return <section className="night-awards">
    <h3><Award/>Tonight’s awards</h3>
    {awards.map(({kind,count,winners})=>{
      const [Icon,title,single,many]=awardTypes[kind]
      const names=winners.map(id=>room.players.find(p=>p.id===id)?.name).filter(Boolean)
      return <article key={kind}>
        <Icon/>
        <div>
          <small>{title}</small>
          <b>{names.join(', ')}</b>
          <p>{count} {count===1?single:many}</p>
        </div>
      </article>
    })}
  </section>
}
