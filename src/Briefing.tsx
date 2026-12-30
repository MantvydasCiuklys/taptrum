import {TeamRules} from './Teams'
import {ArrowLeft,ArrowRight,Check} from 'lucide-react'
import {GameArt} from './GameArt'
import {games,resultHeading,scoringFor,variantTitle} from './games'
import {Rules} from './Rules'
import Avatar from './Avatar'
import type {Props} from './players'
import {useFit} from './useFit'
import './briefing.css'

// Everyone reads the rules on their own screen before the first clock
// starts. The round begins once every phone has tapped "Got it", or earlier
// if the host says so.
export function Briefing({room,busy,action,returnLobby}:Props&{returnLobby:()=>void}){
  const host=room.me==='host'
  const control=host||room.me===room.remote
  // Whoever holds the controls starts the game instead of tapping.
  const crew=room.players.filter(p=>p.connected&&!p.resting&&!p.left&&p.id!==room.remote)
  const gone=room.players.filter(p=>!p.connected&&!p.resting&&!p.left)
  const waiting=crew.filter(p=>!p.answered)
  const ready=crew.length-waiting.length
  const me=room.players.find(p=>p.id===room.me)
  const board=useFit(host&&!room.display,'intro')
  return <div className="match-frame"><main ref={board} className={'room match briefing '+(host?'host':'player')}>
    <div className="briefing-game">
      <GameArt id={room.game} priority/>
      <div>
        <span className="kicker">{variantTitle(room)||'How to play'}</span>
        <h1>{games[room.game].title}</h1>
      </div>
    </div>
    <div className="briefing-guide">
      <Rules game={room.game} options={room}/>
      <h2>{resultHeading(room.game)}</h2>
      <p>{scoringFor(room.game,room.accuracyOnly,room)}</p>
      <TeamRules room={room}/>
    </div>
    {(control||room.display)&&!room.sharedPhone&&crew.length>0&&<div className="briefing-ready" role="status">
      <div aria-hidden="true">{crew.map(p=><span key={p.id} className={p.answered?'ready':''}><Avatar index={p.avatar} size={36}/>{p.answered&&<Check/>}</span>)}</div>
      <span>{ready} / {crew.length} ready{gone.length>0&&' · '+(gone.length>2?gone.length+' phones':gone.map(p=>p.name).join(' and '))+' reconnecting'}</span>
    </div>}
    {control?<div className="host-action">
      <button className="text-button" onClick={returnLobby}><ArrowLeft/>Back to lobby</button>
      <button className="primary" disabled={busy} title={host?'Space or → also works':undefined} onClick={()=>action({type:'begin'})}>Start now<ArrowRight/></button>
    </div>:me&&!me.resting&&!room.display?<div className="briefing-tap">
      {me.answered?<p role="status"><Check/>You’re ready. Waiting for {waiting.length===0?gone[0]?.name??'the host':waiting.length===1?waiting[0].name:waiting.length+' others'}.</p>:
        <button className="primary" disabled={busy} onClick={()=>action({type:'gotIt'})}>Got it</button>}
    </div>:<p className="phone-hint">The game starts when everyone is ready.</p>}
  </main></div>
}
