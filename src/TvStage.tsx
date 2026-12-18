import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Check,Coffee,Headphones,ScanLine,Users} from 'lucide-react'
import {QRCodeSVG} from 'qrcode.react'
import type {Socket} from 'socket.io-client'
import {shopValue} from '../shared/shop.mjs'
import {GameArt} from './GameArt'
import {gameLines} from './gameLines'
import {games,rulesFor} from './games'
import {Face} from './players'
import {useWaves,WaveBadge} from './Wave'
import {atCapacity} from './JoinCard'
import {useRoomOrigin} from './useRoomOrigin'
import Stage from './Room'
import type {Room} from './protocol'
import './tv-stage.css'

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
      <h2><ScanLine/>{full?'Scan to rejoin':'Scan to join'}</h2>
      {origin?<QRCodeSVG value={origin+'/?join='+room.code} marginSize={4}
        size={512} level="M" fgColor="#101012" aria-label="Room QR code"/>:
        <p>{checking?'Finding your network…':'Enter the room code on your phone.'}</p>}
      <span>{full?'Room full · Rejoin with code':'Room code'}</span>
      <strong>{room.code}</strong>
      {origin&&<p>{new URL(origin).host}</p>}
    </section>
    <section className="tv-lineup">
      <div className="tv-wordmark"><img src="/taptrum.svg" alt=""/>Taptrum</div>
      <div className="tv-feature">
        <GameArt id={room.game} priority/>
        <div><h1>{game.title}</h1>
          <p>{room.closeWords?'Close words · Spot the odd word.':gameLines[room.game]}</p>
        </div>
      </div>
      <div className="tv-ready">
        <h2><Users/>Players <span>{count} / 12</span></h2>
        {need>0?<span>Waiting for {need} more</span>:<span className="positive"><Check/>Ready to start</span>}
      </div>
      {players.length?<ul className="tv-guests">
        {players.map(p=><li key={p.id}><Face player={p} small/>
          {waving.includes(p)&&<WaveBadge name={p.name}/>}
          {p.resting&&<Coffee aria-label="Sitting out"/>}</li>)}
      </ul>:<div className="tv-rules">
        <h2>How to play</h2>
        <p>{rulesFor(room.game,room.closeWords)}</p>
      </div>}
    </section>
  </main>
}

// The TV has a public board only. No action gets forwarded to the socket.
// Keep the music on the host device, including during the answer reveal.
function TvGame({room,socket}:{room:Room;socket:Socket}){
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
  return <div inert className="tv-game">
    <Stage room={{...view,display:true}} socket={socket}
      busy action={()=>{}} returnLobby={()=>{}}/>
    {rotate&&<p className="tv-listen">Shop windows · {offset?2:1} / 2</p>}
    {music&&room.phase==='play'&&<p className="tv-listen"><Headphones/>Sound plays on the host’s device</p>}
  </div>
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
  return <div className="tv-stage">
    <div ref={frame} className="tv-frame">
      <div ref={board} className="tv-board">
        {room.phase==='lobby'?<TvLobby room={room}/>:<TvGame room={room} socket={socket}/>}
      </div>
    </div>
  </div>
}
