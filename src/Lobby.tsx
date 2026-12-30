import { lazy, useEffect, useState } from 'react'
import { Pencil, Coffee, ArrowLeftRight, Check, Ellipsis, MonitorPlay, Info, Play, QrCode, Smartphone, Users, UserPlus, Monitor, Hand,WifiOff} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import { ReadyCheck } from './Pacing'
import { ArrowRight, ChevronDown, Gamepad2, LockKeyhole, ShieldCheck } from 'lucide-react'
import { cleanText } from '../shared/input.mjs'
import { IconPicker } from './Home'
import {Nickname} from './Nickname'
import { JoinCard } from './JoinCard'
import { Postcards } from './Postcards'
import GuestCards from './GuestCards'
import ErrandButton from './Errands'
import {PlayerMenu, RemoteHint} from './Remote'
import {GroupPrompt} from './GroupPrompt'
import {MyTeam,TeamsControl} from './Teams'
import {FriendCards,FriendCount} from './FriendCards'
import {NightButton} from './Night'
import {LobbyPicks} from './LobbyPicks'
import {TournamentBanner} from './GameNight'
import {hasSongs} from './music/localClips'
import {replayPack} from './QuizSupply'
import FreshCards from './FreshCards'
import { games,rulesFor } from './games'
import { GameArt } from './GameArt'
import { Face,type Props } from './players'
import type { Player } from './protocol'
import Avatar from './Avatar'
import {useWaves,WaveBadge} from './Wave'
import './lobby.css'

const Library=lazy(()=>import('./Library'))
const GameSettings=lazy(()=>import('./Setup'))
const FlipRoster=lazy(()=>import('./FlipRoster'))
const LocalSongs=lazy(()=>import('./music/LocalSongs'))

function FamilyLabel(){
  return <small className="family-label"><ShieldCheck aria-hidden="true"/>Family mode</small>
}

function EditGuest({room,me,action,busy,close,display}:Props&{me:Player;close:()=>void;display?:()=>void}){
  const [name,rename]=useState(me.name)
  const [avatar,select]=useState(me.avatar)
  const displayName=cleanText(name,16)
  const taken=room.players.some(p=>p.id!==me.id&&p.name.toLowerCase()===displayName.toLowerCase())
  return <Modal className="edit-guest" close={close}>
    <form className="join-form" onSubmit={e=>{
      e.preventDefault()
      if(!busy&&!taken&&displayName)action({type:'profile',name:displayName,avatar},close)
    }}>
      <ModalTitle>Your player</ModalTitle>
      <Nickname name={name} change={rename} busy={busy} taken={room.players.map(player=>player.name)} invalid={taken}/>
      <IconPicker avatar={avatar} select={select}/>
      {taken&&<p role="alert" className="form-error">That name is taken. Try another.</p>}
      <button className="primary" disabled={busy||taken||!displayName}>Save changes</button>
    </form>
    {display&&<button className="text-button switch-display" onClick={display}><Monitor/>Switch to display only</button>}
  </Modal>
}

function StartButton({room,busy,action,remote=false,joinIn}:Props&{remote?:boolean;joinIn?:()=>void}){
  const [check,review]=useState(false)
  const [seatless,askSeat]=useState(false)
  const game=games[room.game]
  const count=room.players.filter(p=>p.connected&&!p.resting).length
  const missing=room.players.filter(p=>!p.connected&&!p.resting&&!p.left)
  const waiting=game.min-count
  const needsSongs=!!room.playlist&&!remote&&!hasSongs(room)
  const label=replayPack(room)?'Replay pack':'Start game'
  const start=()=>action({type:'start',intro:true,chooseWord:true,restartPack:replayPack(room)})
  return <>
    <button className={'primary'+(remote?'':' start')} disabled={busy||waiting>0||needsSongs}
      onClick={()=>joinIn?askSeat(true):game.seconds&&missing.length?review(true):start()}>
      <Play fill="currentColor"/>{remote&&waiting>0?'Waiting for '+waiting+' more':label}
    </button>
    {seatless&&joinIn&&<Modal close={()=>askSeat(false)} className="reconnect-check">
      <ModalTitle>You’re not playing yet</ModalTitle>
      <p>{room.tvConnected?'Join in to play on this phone too, or use it only to run the game on the TV.':'Join in to play on this phone, or keep it as the screen everyone looks at.'}</p>
      <div className="dialog-actions">
        <button className="secondary" disabled={busy} onClick={()=>{askSeat(false);if(game.seconds&&missing.length)review(true);else start()}}>{room.tvConnected?'Just run the game':'Use as the screen'}</button>
        <button className="primary" disabled={busy} onClick={()=>{askSeat(false);joinIn()}}><UserPlus/>Join and play</button>
      </div>
    </Modal>}
    {check&&<Modal close={()=>review(false)} className="reconnect-check">
      <ModalTitle>{!missing.length?'Everyone’s back':missing.length===1?'One phone is offline':missing.length+' phones are offline'}</ModalTitle>
      <p role="status">{missing.length?
        missing.length===1?
          'If you start now, '+missing[0].name+(room.lateJoin?' can join from the next round.':' will sit out this game and keep their seat and wins.'):
          room.lateJoin?'If you start now, they can join from the next round.':'If you start now, the players reconnecting will sit out this game and keep their seats and wins.':
        'Everyone who was reconnecting is ready to play.'}</p>
      <div className="dialog-actions">
        <button className="secondary" onClick={()=>review(false)}>{missing.length?'Wait':'Cancel'}</button>
        <button className="primary" disabled={busy||waiting>0||needsSongs} onClick={start}>{missing.length?'Start with '+count:label}</button>
      </div>
    </Modal>}
  </>
}

const handheld=matchMedia('(pointer: coarse) and (max-width: 760px)')

function WaitingRoom({room,me,action,busy,change,waves}: Props & {me:Player;change:()=>void;waves:Player[]}){
  const game=games[room.game]
  const count=room.players.filter(p=>p.connected&&!p.resting).length
  const [editing,edit]=useState(false)
  const sent=waves.includes(me)
  const other=waves.find(p=>p!==me)
  const picking=room.unpicked&&room.remote!==me.id
  if(me.resting)return <main className="room waiting sitting-out">
    <Avatar index={me.avatar} size={72}/>
    <div className="in-label"><Coffee/>Taking a break</div>
    <h1>Sitting out one game</h1>
    <p>You’ll keep your seat and game night wins. You’re back in when the lobby reopens.</p>
    <button className="primary" disabled={busy} onClick={()=>action({type:'rest',resting:false})}><Play/>Play this game</button>
    <span>{!room.unpicked&&game.title+' · '}Room {room.code}</span>
  </main>
  return <main className="room waiting">
    <section className="you-card">
      <button className="guest-edit" aria-label={'Edit player '+me.name} onClick={()=>edit(true)}>
        <Avatar size={56} index={me.avatar}/>
        <span><small>You’re in</small><strong>{me.name}</strong></span>
        <Pencil/>
      </button>
      <button className="wave-button" aria-label="Wave to the room" disabled={busy||sent}
        onClick={()=>action({type:'wave'})}>
        {sent?<Check/>:<Hand/>}<span aria-live="polite">{sent?'Waved':'Wave'}</span>
      </button>
    </section>
    {editing&&<EditGuest room={room} me={me} busy={busy} action={action} close={()=>edit(false)}/>} 
    {room.unpicked&&<div className="waiting-title">
      <h1>{room.family?'Family room':'Party room'}</h1>
      {picking&&<span role="status">{room.hostOffline?'Host reconnecting…':other?other.name+' waved':''}</span>}
    </div>}
    <TournamentBanner room={room}/>
    {room.remote===me.id?<><RemoteHint/>
      <section className="remote-lobby">
        {room.unpicked?<button className="primary" onClick={change}><Gamepad2/>Choose a game</button>:<>
        <div>
          <button className="secondary small remote-selection" onClick={change}><ArrowLeftRight/>Change game</button>
          <GameSettings key={room.game} room={room} busy={busy} action={action}/>
        </div>
        <TeamsControl room={room} busy={busy} action={action}/>
        <StartButton room={room} busy={busy} action={action} remote/></>}
      </section>
    </>:!picking&&<p className="standby" role="status">{other?<><Hand/>{other.name} waved</>:room.hostOffline?<><WifiOff/>Host reconnecting…</>:<><i/>Waiting for the host to start</>}</p>}
    <GroupPrompt room={room}/>
    <MyTeam room={room} action={action} busy={busy}/>
    {picking&&<LobbyPicks room={room} action={action} busy={busy}/>}
    <section className="in-the-room">
      <h2>In the room <span>{count}</span><small>Code {room.code}</small></h2>
      <ul>{room.players.filter(p=>!p.left).map(p=><li key={p.id} className={p===me?'me':undefined}>
        <Face player={p} small/>{p.resting&&<Coffee aria-label="Sitting out"/>}
        {waves.includes(p)&&<WaveBadge name={p.name}/>}
      </li>)}</ul>
    </section>
    {!room.unpicked&&<section className="panel instructions">
      <GameArt id={room.game} priority size="thumb"/>
      <div>
        <h1>{game.title}{room.family&&<FamilyLabel/>}</h1>
        <p>{room.closeWords&&<b>Close words. </b>}{rulesFor(room.game,room)}</p>
        {room.queue.length>0&&<p className="then">Up next · {games[room.queue[0]].title}</p>}
      </div>
    </section>}
    <div className="waiting-queue">
      {!picking&&<NightButton room={room} action={action} busy={busy}/>}
      <FriendCards key={room.game} room={room} action={action} busy={busy}/>
      {room.remote!==me.id&&<button className="text-button sit-once" disabled={busy}
        onClick={()=>action({type:'rest',resting:true})}><Coffee/>Sit out once</button>}
    </div>
    {room.errands&&<ErrandButton room={room} action={action} busy={busy}/>}
    {room.guestCards&&<GuestCards key={room.guestCards.revision} room={room} action={action} busy={busy}/>}
    <Postcards room={room} action={action} busy={busy}/>
    <FreshCards room={room} busy={busy} action={action}/>
  </main>
}

export default function Lobby({room,action,busy,help,playHere}: Props & {help:()=>void;playHere:()=>void}){
  const waving=useWaves(room)
  const [changing,setChanging] = useState(false)
  const [person,manage] = useState('')
  const [switching,ask]=useState(false)
  const [folded,fold]=useState(false)
  const [qr,showQR]=useState(false)
  const game=games[room.game]
  const count=room.players.filter(p=>p.connected&&!p.resting).length
  const me=room.players.find(p=>p.id===room.me)
  const selected=room.players.find(p=>p.id===person)
  const remote=room.players.find(p=>p.id===room.remote)
  const checking=room.flow?.kind==='ready'
  useEffect(()=>{
    if(checking)setChanging(false)
    window.scrollTo(0,0)
  },[changing,checking])
  if(checking)return <ReadyCheck room={room} busy={busy} action={action}/>
  if(changing && (!me || me===remote)) return <Library busy={busy} current={room.unpicked?undefined:room.game}
    picking family={!!room.family} joined={count} wanted={room.suggestions.map(s=>s.game)}
    skipPicks={[...room.queue,...(room.excluded??[])]} cancel={()=>setChanging(false)}
    choose={(id,options)=>action({type:'game',game:id,options},()=>setChanging(false))}/>

  if(me&&!room.hosting) return <WaitingRoom room={room} me={me} busy={busy} waves={waving} action={action} change={()=>setChanging(true)}/>
  const need=game.min-count
  const choosePhone=room.game==='flip'&&!room.players.length
  const firstGame=room.queue[0]
  const suggestion=room.suggestions.find(s=>!room.excluded?.includes(s.game))
  // Someone hosting from a phone almost always wants to play too.
  const phoneHost=!room.hosting&&!room.sharedPhone&&room.players.length<12&&handheld.matches
  const canFold=room.hosting&&room.players.length>1
  const collapsed=canFold&&folded
  const label=room.players.some(p=>p.resting)?'Playing':'Players'
  const heading=<>{label} <span>{count} / 12</span></>
  const hostButton=room.players.length<12&&<button className={(phoneHost?'primary':'secondary')+' small here-button'} disabled={busy} onClick={playHere}><UserPlus/>{phoneHost?'Join as a player':'Play on this device'}</button>
  return <main className={'room lobby'+(room.hosting?' host-phone':'')}>
    <div className="lobby-title">
      {!room.unpicked&&<GameArt id={room.game} priority/>}
      <h1>{room.unpicked?room.family?'Family room':'Party room':game.title}{!room.unpicked&&room.family&&<FamilyLabel/>}
        {room.group&&<small title={room.group.name}>with {room.group.name}</small>}
        {room.queue.length>0&&<small className="then">Then {games[room.queue[0]].title}{room.queue.length>1&&' +'+(room.queue.length-1)}</small>}</h1>
      <NightButton room={room} action={action} busy={busy}/>
      {!room.unpicked&&<button className="secondary small change-game" aria-label="Change game" title="Change game" onClick={()=>setChanging(true)}>
        <ArrowLeftRight/><span>Change<i> game</i></span>
      </button>}
    </div>
    {choosePhone&&<div className="flip-mode" role="group" aria-label="How will you play?">
      <button aria-pressed={!qr} onClick={()=>showQR(false)}><Smartphone/>One phone</button>
      <button aria-pressed={qr} onClick={()=>showQR(true)}><QrCode/>Join by QR</button>
    </div>}
    {choosePhone&&!qr?<FlipRoster room={room} busy={busy} action={action}/>:<div className="lobby-grid">
      <JoinCard room={room}/>
      <section className="panel roster">
        <div className="roster-head">
          <h2>{canFold?<button className="roster-toggle" onClick={()=>fold(!folded)}
            aria-controls="lobby-players" aria-expanded={!collapsed}>
            {heading}<ChevronDown/>
          </button>:heading}</h2>
          {room.unpicked?room.family&&<span className="family-tag"><ShieldCheck/>Family mode</span>:
            <button className="text-button" aria-label="Game rules" onClick={help}><Info/><span>Game rules</span></button>}
        </div>
        {room.players.length===0?
          <div className="empty-roster">
            <div className="scan-demo"><Smartphone/>{room.locked?<LockKeyhole/>:<QrCode/>}</div>
            <h3>{room.locked?'Room locked':'Waiting for players'}</h3>
            <p>{room.locked?'Unlock the room to let others join.':'Scan the QR code or send the invite link.'}</p>
            {hostButton}
          </div>:
          <div className="players" id="lobby-players" hidden={collapsed} aria-live="polite">{room.players.map(p=>
            <button key={p.id} className={p===me?'own-seat':p.resting?'rest-seat':''} onClick={()=>manage(p.id)} aria-label={'Manage '+p.name+(p.resting?' · Sitting out':'')}>
              <Face player={p} small={room.players.length>6}/>{p.resting?<span className="rest-status"><Coffee/>Sitting out</span>:p===me?<span>You <Pencil/></span>:p===remote?<MonitorPlay aria-label="Runs the game"/>:<Ellipsis/>}
              {waving.includes(p)&&<WaveBadge name={p.name}/>}
            </button>)}
          </div>}
        {collapsed&&waving.length>0&&<button className="text-button roster-wave" onClick={()=>fold(false)}>
          <Hand/>{waving[0].name} waved
        </button>}
        {selected===me&&me&&<EditGuest room={room} me={me} busy={busy} action={action} close={()=>manage('')}
          display={()=>{manage('');ask(true)}}/>}
        {selected&&selected!==me&&<PlayerMenu room={room} action={action} busy={busy} player={selected} close={()=>manage('')}/>}
        {room.players.length>0&&(room.hosting?
          <button className="text-button screen-switch" onClick={()=>ask(true)}><Monitor/>Switch to display only</button>:
          <div className="seat-options">{hostButton}<TeamsControl room={room} busy={busy} action={action}/>
            {remote&&<div className="remote-roster"><MonitorPlay/><span>{remote.name}</span> is running the game</div>}
          </div>)}
        {switching&&<Modal close={()=>ask(false)}>
          <ModalTitle>Use as a shared screen?</ModalTitle>
          <p>Your seat and game night wins will be removed. You’ll still host this room and can join on a separate phone.</p>
          <div className="dialog-actions">
            <button className="secondary" onClick={()=>ask(false)}>Cancel</button>
            <button className="primary" disabled={busy} onClick={()=>action({type:'screenOnly'},()=>ask(false))}>Display only</button>
          </div>
        </Modal>}
        {room.unpicked?<div className="pick-first">
          {firstGame?<button className="secondary" disabled={busy} onClick={()=>action({type:'nextGame'})}>
            <GameArt id={firstGame}/><span>First in queue<b>{games[firstGame].title}</b></span><ArrowRight/>
          </button>:suggestion?<button className="secondary" disabled={busy} onClick={()=>action({type:'game',game:suggestion.game})}>
            <GameArt id={suggestion.game}/><span>{suggestion.votes===1?'Guest suggestion':suggestion.votes+' votes'}<b>{games[suggestion.game].title}</b></span><ArrowRight/>
          </button>:<p>Pick a game now or wait for friends to suggest one.</p>}
          <button className="primary" onClick={()=>setChanging(true)}><Gamepad2/>Choose a game</button>
        </div>:<>
        {room.hosting&&<TeamsControl room={room} busy={busy} action={action}/>}
        <div className="game-settings">
          <TournamentBanner room={room}/>
          {room.guestCards&&<GuestCards key={room.guestCards.revision} room={room} action={action} busy={busy}/>}
          <GameSettings key={room.game} room={room} busy={busy} action={action}/>
          {room.hosting&&<FriendCards key={'mine-'+room.game} room={room} busy={busy} action={action}/>}
          {room.game==='intro'&&!room.family&&<LocalSongs room={room} busy={busy} action={action}/>}
        </div>
        <div className="start-line">
          <FriendCount room={room} busy={busy} action={action}/>
          {need<=0&&count>(room.hosting?1:0)?<button className="secondary ready-request" disabled={busy||!!room.playlist&&!hasSongs(room)}
            onClick={()=>action({type:'checkReady',restartPack:replayPack(room)})}>
            <Users/>Ready check
          </button>:<div className={'min-count'+(need<=0?' ready':'')}>{need>0?<Users/>:<Check/>}
            <span>{need>0?'Need '+need+(count?' more':'')+(need===1?' player':' players'):room.hosting?'You’re playing':'Ready to play'}</span>
          </div>}
          <StartButton room={room} busy={busy} action={action} joinIn={phoneHost?playHere:undefined}/>
        </div>
        </>}
      </section>
    </div>}
    {(!choosePhone||qr)&&room.errands&&<ErrandButton room={room} action={action} busy={busy}/>}
    {room.hosting&&<GroupPrompt room={room}/>}
    {(!choosePhone||qr)&&<Postcards room={room} action={action} busy={busy}/>}
  </main>
}
