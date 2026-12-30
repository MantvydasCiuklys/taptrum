import {Crown,Shuffle,Users} from 'lucide-react'
import {leadingTeams,relayPlan,takesTeams,teamNames,teamScores,teamsFrom} from '../shared/teams.mjs'
import {TeamMark} from './TeamMark'
import {BalanceRelay,tournamentRelay} from './GameNight'
import {games} from './games'
import {standing} from './finale'
import type {Props} from './players'
import type {Room} from './protocol'

const points=(average:number,high:number)=>high<100
  ?average.toLocaleString(undefined,{maximumFractionDigits:1}):Math.round(average).toLocaleString()

// The two averages, side by side. They decide the game when teams are on.
export function TeamBoard({room,final=false}:{room:Room;final?:boolean}){
  if(!room.teams)return null
  const sides=teamScores(final?standing(room):room.players.filter(p=>!p.left))
  if(!sides.length)return null
  const high=Math.max(...sides.map(side=>side.average))
  const lead=leadingTeams(sides.flatMap(side=>side.members))
  const ahead=lead.length===1?lead[0]:undefined
  return <div className={'team-board'+(final?' final':'')} role="group" aria-label="Average points per player">
    {sides.map(({team,members,average})=><div key={team} className={'team-'+team+(team===ahead?' ahead':'')}>
      <span><TeamMark team={team} silent/>{teamNames[team]}{team===ahead&&<Crown aria-label="In the lead"/>}</span>
      <strong>{points(average,high)}</strong>
      <small>{final?members.map(p=>p.name).join(', '):'average of '+members.length}</small>
    </div>)}
  </div>
}

export function teamResult(room:Room){
  if(!room.teams)return
  const best=leadingTeams(standing(room))
  const mine=room.players.find(p=>p.id===room.me)?.team
  return !best.length?'No points this time':best.length>1?'It’s a tie!':best[0]===mine?'Your team wins!':teamNames[best[0]]+' wins!'
}

// Where someone's side stands, for the place beside their own points.
export function teamPlace(room:Room){
  if(!room.teams)return
  const best=leadingTeams(room.players.filter(p=>!p.left))
  const mine=room.players.find(p=>p.id===room.me)?.team
  if(mine===undefined||!best.length)return
  return best.length>1?'Tied':best[0]===mine?'Ahead':'Behind'
}

// Before the first round, say what the sides mean for the score.
export function TeamRules({room}:{room:Room}){
  if(!room.teams)return null
  const team=room.players.find(p=>p.id===room.me)?.team
  return <p className={'team-rules'+(team===undefined?'':' team-'+team)}>{team!==undefined&&<strong><TeamMark team={team} silent/>You’re on {teamNames[team]}</strong>}
    <span>The team with the higher average score wins.</span></p>
}

function relayLobby(room:Room){
  if(room.game!=='flip'||!room.teamRelay||room.night?.tournament?.active)return
  const active=room.players.filter(p=>p.connected&&!p.resting&&!p.left)
  if(active.length<teamsFrom)return
  return {plan:room.teams?relayPlan(active):undefined}
}

// For whoever runs the lobby.
export function TeamsControl({room,busy,action}:Props){
  if(tournamentRelay(room))return <BalanceRelay room={room} busy={busy} action={action}/>
  if(room.teams===undefined)return null
  const relay=relayLobby(room)
  const plan=relay?.plan
  const here=room.players.filter(p=>p.connected&&!p.resting)
  const empty=room.teams&&here.length>1?teamNames.find((_,team)=>!here.some(p=>p.team===team)):undefined
  return <><div className="teams-control">
    <button className="text-button" aria-pressed={room.teams} disabled={busy}
      onClick={()=>action({type:'teams',op:room.teams?'off':'on'})}><Users/>{relay?'Choose relay teams':room.teams?'Playing in two teams':'Play in two teams'}
      <i aria-hidden="true"/></button>
    {room.teams&&<button className="text-button" disabled={busy} onClick={()=>action({type:'teams',op:'shuffle'})}><Shuffle/>Shuffle</button>}
  </div>
  {relay?<p className="relay-team-preview" role="status">
    {plan?<>{plan.sides.map((side,i)=><b key={i} className={'team-'+i}>
      <TeamMark team={i} silent/>{teamNames[i]} · {side.length}
    </b>)}
    {!!plan.moved.length&&<span>{new Intl.ListFormat('en').format(plan.moved.map(p=>p.name))}
      {plan.moved.length===1?' joins ':' join '}{teamNames[plan.target]} to balance this relay only.</span>}</>:
    'Teams will be drawn at the start.'}
  </p>:empty&&<p className="team-empty" role="status">{empty} has nobody yet. Shuffle, or you’ll play without teams.</p>}</>
}

// A guest's own side while they wait.
export function MyTeam({room,busy,action}:Props){
  if(tournamentRelay(room))return null
  const team=room.players.find(p=>p.id===room.me)?.team
  const relay=relayLobby(room)
  if(relay&&!relay.plan)return room.me===room.remote?null:<p className="relay-team-auto">Relay teams will be drawn at the start.</p>
  if(!room.teams||team===undefined||!takesTeams(room.game))return null
  const moved=relay?.plan?.moved.some(p=>p.id===room.me)
  return <p className={'my-team team-'+team}><TeamMark team={team} silent/>
    {moved?'Lobby team · '+teamNames[team]:'You’re on '+teamNames[team]+' for '+games[room.game].title}
    <button className="text-button" disabled={busy} onClick={()=>action({type:'teams',op:'switch'})}>Switch</button>
    {moved&&<span role="status">To balance this relay, you’ll play for <b className={'team-'+(1-team)}>{teamNames[1-team]}</b> this game.</span>}
  </p>
}
