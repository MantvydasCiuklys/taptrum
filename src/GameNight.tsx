import {relayPlan,teamNames as teams} from '../shared/teams.mjs'
import {useState} from 'react'
import {ArrowLeftRight, Pause, Play, RotateCcw, Shuffle, Trophy, Users} from 'lucide-react'
import type {Action,Room,TournamentReason} from './protocol'
import type {Props} from './players'
import {Modal,ModalTitle} from './Dialog'
import './game-night.css'

const noPoint:Record<TournamentReason,string>={
  missing:'Both teams need a player in this game.',
  group:'This is a group game. The tournament score stays the same.',
  shared:'One-phone games sit outside the tournament.',
  split:'This lineup needs separate crews. Balance the teams in the lobby to score this game.',
  zero:'Neither team scored. No tournament point this time.',
}

function crewLabel(room:Room){
  if(room.game==='bill')return 'Coral plays as Dawn. Blue plays as Dusk.'
  if(room.game==='cross')return 'Your teams play Word Crossing together.'
  return 'Your tournament teams play the relay together.'
}

// A tournament owns the sides even when ordinary team scoring is off.
// Only count players who would actually receive a turn if we start now.
export function tournamentRelay(room:Room){
  const cup=room.night?.tournament
  if(!cup?.active||room.phase!=='lobby'||room.game!=='flip'||!room.teamRelay||room.sharedPhone)return
  const players=room.players.filter(p=>p.connected&&!p.resting&&!p.left)
    .map(p=>({id:p.id,name:p.name,team:cup.teams.findIndex(ids=>ids.includes(p.id))}))
  const plan=relayPlan(players)
  if(!plan)return
  const counts=teams.map((_,i)=>players.filter(p=>p.team===i).length)
  return {...plan,players,counts,revision:cup.revision}
}

function tournamentNote(room:Room){
  const cup=room.night.tournament!
  const relay=tournamentRelay(room)
  if(relay){
    const ready=relay.counts.join(' vs ')+' ready. '
    return ready+(relay.moved.length?'Unless the host balances teams, the relay draws new sides and won’t count.':crewLabel(room))
  }
  return cup.reason?noPoint[cup.reason]:cup.crews?crewLabel(room):''
}

export function BalanceRelay({room,busy,action}:Props){
  const [review,ask]=useState<string>()
  const plan=tournamentRelay(room)
  if(!plan?.moved.length||room.display||room.flow||room.me!=='host'&&room.me!==room.remote)return null
  const lineup=JSON.stringify([plan.revision,plan.players])
  const names=new Intl.ListFormat('en').format(plan.moved.map(p=>p.name))
  const close=()=>ask(undefined)
  return <>
    <button className="secondary small cup-balance" disabled={busy} aria-haspopup="dialog"
      onClick={()=>ask(lineup)}><ArrowLeftRight/>Balance tournament teams</button>
    {review&&<Modal className="cup-confirm" close={close}>
      <ModalTitle>Balance teams?</ModalTitle>
      {review!==lineup?<><p role="status">The lineup changed. Check the teams again before moving anyone.</p>
        <button className="secondary" onClick={close}>Back to teams</button></>:<>
        <p>Move <b>{names}</b> from {teams[1-plan.target]} to {teams[plan.target]} for a {plan.sides.map(s=>s.length).join(' vs ')} relay?</p>
        <p>The new tournament teams stay for later games. Offline players and anyone sitting out keep their sides.</p>
        <div className="dialog-actions">
          <button className="secondary" onClick={close}>Cancel</button>
          <button className="primary" disabled={busy} onClick={()=>action({type:'tournament',request:'balance',
            revision:plan.revision,seats:plan.players.map(p=>p.id)},close)}>Move to {teams[plan.target]}</button>
        </div>
      </>}
    </Modal>}
  </>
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
  const label=side<0?'Team tournament':tournamentRelay(room)?.moved.length?'Tournament · '+teams[side]:'You’re on '+teams[side]
  const note=tournamentNote(room)
  return <section className="cup-banner">
    <div><Users/><b>{label}</b><span>Coral {cup.wins[0]}</span><span>Blue {cup.wins[1]}</span></div>
    {note&&<p>{note}</p>}
  </section>
}

export function TournamentPanel({room,action,busy}:Props){
  const cup=room.night.tournament
  const control=!room.display&&(room.me==='host'||room.me===room.remote)&&room.phase==='lobby'
  const [reset,ask]=useState(false)
  function change(request:Exclude<Extract<Action,{type:'tournament'}>['request'],'balance'>,id?:string) {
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
      <p role="status">{cup.active?cup.games+' '+(cup.games===1?'game':'games')+' counted.':'Tournament paused. Your teams and scores are saved.'} {cup.active&&tournamentNote(room)}</p>
      {control&&<BalanceRelay room={room} busy={busy} action={action}/>}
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
  if(room.display)return <section className="cup-tv" aria-label="Team tournament">
    <b><Trophy/>{counted?line:'Tournament standings'}</b>
    {teams.map((name,index)=><span key={name}>{name} <strong>{cup.wins[index]}</strong></span>)}
  </section>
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
