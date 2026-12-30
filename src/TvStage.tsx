import {Rules} from './Rules'
import {lazy,Suspense,useEffect,useLayoutEffect,useRef} from 'react'
import {Check,Coffee,Headphones,ScanLine,Users,LockKeyhole,WifiOff} from 'lucide-react'
import {QRCodeSVG} from 'qrcode.react'
import type {Socket} from 'socket.io-client'
import {GameArt} from './GameArt'
import {Stamp} from './Postcards'
import {TournamentBanner} from './GameNight'
import {gameInfo} from './gameInfo'
import {games} from './games'
import {atCapacity,Face,ScoreList} from './players'
import {useWaves,WaveBadge} from './Wave'
import {useRoomOrigin} from './useRoomOrigin'
import Stage,{hasRoundScores,prepareGame} from './Room'
import { ReadyCheck } from './Pacing'
import {roundLabel} from './play/round'
import type {Room} from './protocol'
import './tv-stage.css'
import './tv-receiver.css'

function TvLobby({room}:{room:Room}){
  const waving=useWaves(room)
  const {origin,checking}=useRoomOrigin()
  const game=games[room.game]
  const players=room.players.filter(p=>!p.left)
  const count=players.filter(p=>p.connected&&!p.resting).length
  const need=game.min-count
  const full=atCapacity(room)
  const favorite=room.unpicked?room.suggestions[0]:undefined
  const tied=favorite?room.suggestions.filter(p=>p.votes===favorite.votes).length:0
  const votes=room.suggestions.reduce((sum,p)=>sum+p.votes,0)
  return <main className="tv-lobby">
    <section className="tv-join">
      {room.locked?<><LockKeyhole className="tv-locked"/><h2>Room locked</h2>
        <p>Returning players can reconnect on their phones.</p></>:<>
      <h2><ScanLine/>{full?'Scan to rejoin':'Scan to join'}</h2>
      {origin?<QRCodeSVG value={origin+'/?join='+room.code} marginSize={4}
        size={512} level="M" fgColor="#101012" title="Room QR code"/>:
        <p>{checking?'Finding your network…':'Enter the room code on your phone.'}</p>}
      <span>{full?'Room full · Rejoin with code':'Room code'}</span>
      <strong>{room.code}</strong>
      {origin&&<p>{new URL(origin).host}</p>}
      </>}
    </section>
    <section className="tv-lineup">
      <div className="tv-wordmark"><img src="/taptrum.svg" alt=""/>Taptrum</div>
      <div className={'tv-feature'+(tied===1?' tv-favorite':'')}>
        {!room.unpicked&&<GameArt id={room.game} priority/>}
        {favorite&&tied===1&&<GameArt id={favorite.game} priority/>}
        <div><h1>{room.unpicked?room.family?'Family room':'Party room':game.title}</h1>
          <p>{favorite?tied>1?tied+' games tied. Vote on your phone.':
            <>{favorite.votes===1?'Suggested':'Leading'} · <b>{games[favorite.game].title}</b></>:
            room.unpicked?'Suggest a game on your phone.':room.closeWords?'Close words · Spot the odd word.':gameInfo[room.game].line}</p>
        </div>
      </div>
      <TournamentBanner room={room}/>
      <div className="tv-ready">
        <h2><Users/>Players <span>{count} / 12</span></h2>
        {room.unpicked?<span>{votes?votes+(votes===1?' vote':' votes'):'Choosing a game'}</span>:room.game==='flip'&&!players.length?<span>Share the host phone or scan to join</span>:
          need>0?<span>Waiting for {need} more</span>:<span className="positive"><Check/>Ready to start</span>}
      </div>
      {players.length>0?<ul className="tv-guests">
        {players.map(p=><li key={p.id}><Face player={p} small/>
          {waving.includes(p)&&<WaveBadge name={p.name}/>}
          {p.resting&&<Coffee aria-label="Sitting out"/>}</li>)}
      </ul>:null}
      {players.length<=4&&<div className="tv-rules">
        <h2>{room.unpicked?'Join the party':'How to play'}</h2>
        {room.unpicked?<p>{room.locked?'Ask your host to open the room.':'Scan the code, pick a name and keep your phone handy.'}</p>:
          <Rules game={room.game} options={room}/>}
      </div>}
      {room.errands&&<p className="tv-errand">Secret Errands · {room.errands.scores.length?
        room.errands.scores.reduce((n,p)=>p.total+n,0)+' completed tonight':'Pick a challenge on your phone'}</p>}
      {room.postcards?.wall[0]&&<Stamp card={room.postcards.wall[0]} room={room}/>}
    </section>
  </main>
}

// The TV has a public board only. No action gets forwarded to the socket.
// Keep the music on the host device, including during the answer reveal.
function TvGame({room,socket,sideScores}:{room:Room;socket:Socket;sideScores:boolean}){
  // Keep controls inert, including links, the score controls and gallery
  // actions. Mirror the readable text outside that subtree for screen
  // readers. The public projection is the only source of text here.
  const screen=useRef<HTMLDivElement>(null)
  const timer=useRef<HTMLSpanElement>(null)
  const transcript=useRef<HTMLParagraphElement>(null)
  useEffect(()=>{
    const source=screen.current!, target=transcript.current!
    let frame=0
    const update=()=>{
      if(frame)return
      frame=requestAnimationFrame(()=>{
        frame=0
        const header=source.querySelector<HTMLElement>('.round-bar')?.innerText
        const copy=source.innerText
        const body=header&&copy.startsWith(header)?copy.slice(header.length).trimStart():copy
        const images=[...source.querySelectorAll<HTMLElement>('[role="img"][aria-label]')]
          .filter(el=>el.getClientRects().length&&!el.closest('[aria-hidden="true"]'))
          .map(el=>el.getAttribute('aria-label'))
        const text=[body,...images].join('\n')
        const time=source.querySelector('[role="timer"]')?.textContent??''
        if(timer.current&&time!==timer.current.textContent)timer.current.textContent=time
        if(text!==target.textContent)target.textContent=text
      })
    }
    const watcher=new MutationObserver(update)
    watcher.observe(source,{subtree:true,childList:true,characterData:true})
    update()
    return ()=>{watcher.disconnect();cancelAnimationFrame(frame)}
  },[])
  const label=room.tiebreak?.stage==='answer'?'Sudden death':room.phase==='final'?'Final results':room.phase==='intro'?'How to play':roundLabel(room)+
    (room.pausedMs?' · Paused':room.phase==='reveal'?' · Results':'')
  const music=room.game==='mix'
  const view=music?{...room,audio:undefined}:room
  return <>
    <main className="tv-transcript">
      <h1 aria-live="polite" aria-atomic="true">{games[room.game].title} · {label}</h1>
      <span ref={timer} role="timer"/>
      <p ref={transcript}/>
    </main>
    <div inert className={'tv-game big-board'+(sideScores?' tv-columns':'')} ref={screen}>
      <Stage room={{...view,display:true}} socket={socket} sideScores={sideScores}
        busy action={()=>{}} returnLobby={()=>{}}/>
      {sideScores&&<div className="tv-rail">
        <ScoreList room={{...view,display:true}}/>
        <TvInvite room={room}/>
      </div>}
      {music&&room.phase==='play'&&<p className="tv-listen"><Headphones/>Sound plays on the host’s device</p>}
    </div>
  </>
}

function TvInvite({room}:{room:Room}){
  const {origin}=useRoomOrigin()
  const label='Join next '+(room.lateJoin?'round':'game')
  return <aside className="tv-invite">
    {origin&&<QRCodeSVG value={origin+'/?join='+room.code} marginSize={4}
      size={512} level="M" fgColor="#101012" aria-label={label}/>}
    <div><h2>{label}</h2><strong>{room.code}</strong></div>
  </aside>
}

function LargeInvite({room}:{room:Room}){
  const {origin,checking}=useRoomOrigin()
  const count=room.players.filter(player=>!player.left).length+(room.waitingCount??0)
  const label=room.phase==='lobby'||room.phase==='final'?'Scan to join':room.lateJoin?'Join next round':'Join next game'
  return <main className="tv-big-invite">
    <div>
      <img className="pair-brand" alt="Taptrum" src="/wordmark.svg" width="534" height="118"/>
      <h1>{origin||checking?label:'Join with code'}</h1>
      {origin&&<p>{new URL(origin).host}</p>}
      <strong aria-label={'Room code '+room.code}>{room.code}</strong>
      <span role="status"><Users/>{count} / 12 in the room</span>
    </div>
    {origin?<QRCodeSVG value={origin+'/?join='+room.code} marginSize={4}
      size={960} level="M" fgColor="#101012" title="Scan to join the room"/>:
      checking&&<span className="tv-qr-space" aria-hidden="true"/>}
  </main>
}

// The lobby and the pause screen show the code large. During a game a small
// one is enough for someone who walks in late.
function LateCode({room}:{room:Room}){
  const {origin}=useRoomOrigin()
  if(room.locked||!['intro','play'].includes(room.phase)||room.pausedMs||room.sharedPhone||atCapacity(room))return null
  return <p className="tv-code">{origin?<>Join <span>at {new URL(origin).host}</span></>:'Join with code'}<b>{room.code}</b></p>
}

const Highlights=lazy(()=>import('./Highlights').then(m=>({default:m.Highlights})))

export default function TvStage({room,socket}:{room:Room;socket:Socket}){
  const upcoming=room.phase==='lobby'&&!room.unpicked?room.game:room.phase==='final'?room.queue[0]:undefined
  useEffect(()=>{
    if(upcoming)void prepareGame(upcoming)
  },[upcoming])
  const frame=useRef<HTMLDivElement>(null)
  const board=useRef<HTMLDivElement>(null)
  // Fit new boards before paint. Fonts, artwork and player activity can
  // change the size later. Batch those changes outside ResizeObserver so
  // our own padding update never triggers a second pass during delivery.
  useLayoutEffect(()=>{
    const area=frame.current!, panel=board.current!
    let frameId=0
    let fitted=''
    const sizes=()=>[area.clientWidth,area.clientHeight,panel.offsetWidth,panel.offsetHeight].join()
    const fit=()=>{
      frameId=0
      if(sizes()===fitted)return
      // A round fills the screen from the top, so its title and clock stay
      // put between steps. Everything else sits in the middle.
      const width=area.clientWidth,height=area.clientHeight
      if(!width||!height||!panel.offsetWidth)return
      const round=!panel.matches('.with-invite,.with-rail')&&panel.querySelector('.round-bar~.gameplay:not([hidden])')
      // A short reveal may have the invite as its tallest element. Measure
      // without any padding left over from the previous board or viewport.
      if(panel.style.getPropertyValue('--tv-spare'))panel.style.removeProperty('--tv-spare')
      const natural=panel.offsetHeight,base=panel.offsetWidth
      const spare=round?Math.max(0,Math.floor(base*height/width-natural)):0
      if(spare)panel.style.setProperty('--tv-spare',spare+'px')
      const scale=Math.min(width/base,height/(natural+spare))
      panel.style.transform='scale('+scale+')'
      fitted=sizes()
    }
    fit()
    const observer=new ResizeObserver(()=>{
      if(!frameId&&sizes()!==fitted)frameId=requestAnimationFrame(fit)
    })
    observer.observe(area)
    observer.observe(panel)
    return ()=>{
      observer.disconnect()
      cancelAnimationFrame(frameId)
    }
  },[room.game,room.phase,room.round,room.stage,room.pausedMs,room.tvDistance,room.highlight])
  const invite=!room.highlight&&(room.phase==='reveal'||room.phase==='final'||!!room.pausedMs)&&!room.locked&&!room.sharedPhone&&!atCapacity(room)
  const large=room.tvInvite==='showing'
  const sideScores=!!room.tvDistance&&invite&&room.phase==='reveal'&&hasRoundScores(room)&&room.game!=='identity'
  return <div className={'tv-stage'+(room.tvDistance?' tv-distance':'')+(room.unpicked?' tv-unpicked':'')}>
    {room.hostOffline&&<p className="tv-host-away" role="status"><WifiOff/>{room.players.some(p=>p.connected)&&!room.sharedPhone?'Host reconnecting. A player can take over soon.':'Host reconnecting…'}</p>}
    <LateCode room={room}/>
    {large&&<LargeInvite room={room}/>}
    <div ref={frame} className="tv-frame" aria-hidden={large||undefined}>
      <div ref={board} className={'tv-board'+(sideScores?' with-rail':invite?' with-invite':'')}>
        {room.highlight?<Suspense fallback={null}><Highlights room={room}/></Suspense>:
          room.flow?.kind==='ready'?<ReadyCheck room={{...room,display:true}} busy action={()=>{}}/>:
          room.phase==='lobby'?<TvLobby room={room}/>:<TvGame room={room} socket={socket} sideScores={sideScores}/>}
        {invite&&!sideScores&&<TvInvite room={room}/>}
      </div>
    </div>
  </div>
}
