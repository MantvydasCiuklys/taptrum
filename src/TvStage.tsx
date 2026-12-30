import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Check,Coffee,Headphones,ScanLine,Users,LockKeyhole} from 'lucide-react'
import {QRCodeSVG} from 'qrcode.react'
import type {Socket} from 'socket.io-client'
import {shopValue} from '../shared/shop.mjs'
import {GameArt} from './GameArt'
import {Stamp} from './Postcards'
import {TournamentBanner} from './GameNight'
import {gameLines} from './gameLines'
import {games,rulesFor} from './games'
import {atCapacity,Face} from './players'
import {useWaves,WaveBadge} from './Wave'
import {useRoomOrigin} from './useRoomOrigin'
import Stage from './Room'
import { ReadyCheck } from './Pacing'
import {roundLabel} from './play/round'
import type {Room} from './protocol'
import './tv-stage.css'
import './tv-receiver.css'
import './host.css'

function TvLobby({room}:{room:Room}){
  const waving=useWaves(room)
  const {origin,checking}=useRoomOrigin()
  const game=games[room.game]
  const players=room.players.filter(p=>!p.left)
  const count=players.filter(p=>p.connected&&!p.resting).length
  const need=game.min-count
  const full=atCapacity(room)
  return <main className="tv-lobby">
    <section className="tv-join">
      {room.locked?<><LockKeyhole className="tv-locked"/><h2>Room locked</h2>
        <p>Returning players can reconnect on their phones.</p></>:<>
      <h2><ScanLine/>{full?'Scan to rejoin':'Scan to join'}</h2>
      {origin?<QRCodeSVG value={origin+'/?join='+room.code} marginSize={4}
        size={512} level="M" fgColor="#101012" aria-label="Room QR code"/>:
        <p>{checking?'Finding your network…':'Enter the room code on your phone.'}</p>}
      <span>{full?'Room full · Rejoin with code':'Room code'}</span>
      <strong>{room.code}</strong>
      {origin&&<p>{new URL(origin).host}</p>}
      </>}
    </section>
    <section className="tv-lineup">
      <div className="tv-wordmark"><img src="/taptrum.svg" alt=""/>Taptrum</div>
      <div className="tv-feature">
        {!room.unpicked&&<GameArt id={room.game} priority/>}
        <div><h1>{room.unpicked?room.family?'Family room':'Party room':game.title}</h1>
          <p>{room.unpicked?'Suggest a game on your phone.':room.closeWords?'Close words · Spot the odd word.':gameLines[room.game]}</p>
        </div>
      </div>
      <TournamentBanner room={room}/>
      <div className="tv-ready">
        <h2><Users/>Players <span>{count} / 12</span></h2>
        {room.unpicked?<span>Choosing a game</span>:room.game==='flip'&&!players.length?<span>Share the host phone or scan to join</span>:
          need>0?<span>Waiting for {need} more</span>:<span className="positive"><Check/>Ready to start</span>}
      </div>
      {players.length?<ul className="tv-guests">
        {players.map(p=><li key={p.id}><Face player={p} small/>
          {waving.includes(p)&&<WaveBadge name={p.name}/>}
          {p.resting&&<Coffee aria-label="Sitting out"/>}</li>)}
      </ul>:<div className="tv-rules">
        <h2>{room.unpicked?'Join the party':'How to play'}</h2>
        <p>{room.unpicked?room.locked?'Ask your host to open the room.':'Scan the code, pick a name and keep your phone handy.':rulesFor(room.game,room)}</p>
      </div>}
      {room.errands&&<p className="tv-errand">Secret Errands · {room.errands.scores.length?
        room.errands.scores.reduce((n,p)=>p.total+n,0)+' completed tonight':'Pick a challenge on your phone'}</p>}
      {room.postcards?.wall[0]&&<Stamp card={room.postcards.wall[0]} room={room}/>}
    </section>
  </main>
}

// The TV has a public board only. No action gets forwarded to the socket.
// Keep the music on the host device, including during the answer reveal.
function TvGame({room,socket}:{room:Room;socket:Socket}){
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
  const label=room.tiebreak?.stage==='answer'?'Sudden death':room.phase==='final'?'Final results':roundLabel(room)+
    (room.pausedMs?' · Paused':room.phase==='reveal'?' · Results':'')
  const music=room.game==='mix'
  // Larger groups normally page through six shops at a time. Cycle those
  // same pages on the display while keeping the full score table in view.
  const shops=room.game==='shop'&&room.phase==='reveal'?room.shop?.shops:undefined
  const rotate=!!shops&&shops.length>6
  const [offset,setOffset]=useState(0)
  useEffect(()=>{
    if(!rotate)return
    const handle=window.setInterval(()=>setOffset(n=>n?0:6),6500)
    return ()=>{clearInterval(handle);setOffset(0)}
  },[rotate])
  let view=music?{...room,audio:undefined}:room
  if(rotate&&room.shop){
    const ranked=shops.slice().sort((a,b)=>shopValue(b.stock)-shopValue(a.stock))
    view={...room,shop:{...room.shop,shops:ranked.slice(offset,offset+6)}}
  }
  return <>
    <main className="tv-transcript">
      <h1 aria-live="polite" aria-atomic="true">{games[room.game].title} · {label}</h1>
      <span ref={timer} role="timer"/>
      <p ref={transcript}/>
    </main>
    <div inert className="tv-game" ref={screen}>
      <Stage room={{...view,display:true}} socket={socket}
        busy action={()=>{}} returnLobby={()=>{}}/>
      {rotate&&<p className="tv-listen">Shop windows · {offset?2:1} / 2</p>}
      {music&&room.phase==='play'&&<p className="tv-listen"><Headphones/>Sound plays on the host’s device</p>}
    </div>
  </>
}

function TvInvite({room}:{room:Room}){
  const {origin}=useRoomOrigin()
  return <aside className="tv-invite">
    {origin&&<QRCodeSVG value={origin+'/?join='+room.code} marginSize={4}
      size={512} level="M" fgColor="#101012" aria-label="Scan for the next game"/>}
    <div><h2>Join next game</h2><strong>{room.code}</strong></div>
  </aside>
}

export default function TvStage({room,socket}:{room:Room;socket:Socket}){
  const frame=useRef<HTMLDivElement>(null)
  const board=useRef<HTMLDivElement>(null)
  // Refit whenever fonts, game content or fullscreen dimensions change.
  // Read layout sizes before transforms to avoid a resize feedback loop.
  useLayoutEffect(()=>{
    const area=frame.current!, panel=board.current!
    const fit=()=>{
      const scale=Math.min(area.clientWidth/panel.offsetWidth,area.clientHeight/panel.offsetHeight)
      panel.style.transform='scale('+scale+')'
    }
    fit()
    const observer=new ResizeObserver(fit)
    observer.observe(area)
    observer.observe(panel)
    return ()=>observer.disconnect()
  },[])
  const invite=(room.phase==='reveal'||room.phase==='final')&&!room.locked&&!room.sharedPhone&&!atCapacity(room)
  return <div className={'tv-stage'+(room.tvDistance?' tv-distance':'')+(room.unpicked?' tv-unpicked':'')}>
    <div ref={frame} className="tv-frame">
      <div ref={board} className={'tv-board'+(invite?' with-invite':'')}>
        {room.flow?.kind==='ready'?<ReadyCheck room={{...room,display:true}} busy action={()=>{}}/>:
          room.phase==='lobby'?<TvLobby room={room}/>:<TvGame room={room} socket={socket}/>}
        {invite&&<TvInvite room={room}/>}
      </div>
    </div>
  </div>
}
