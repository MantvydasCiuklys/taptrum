import {lazy,Suspense,useEffect,useRef,useState,useSyncExternalStore} from 'react'
import {Cast,Maximize,Minimize,MonitorOff,Volume2,VolumeX} from 'lucide-react'
import {QRCodeSVG} from 'qrcode.react'
import type {Socket} from 'socket.io-client'
import {useRoomOrigin} from './useRoomOrigin'
import {useWakeLock} from './useWakeLock'
import {DeliveryStatus} from './DeliveryStatus'
import {receiveRoom} from './roomClock'
import {sendTvCode} from './presentation'
import * as sound from './sound'
import BackgroundMusic from './music/BackgroundMusic'
import {games} from './games'
import {playFinal} from './finale'
import Midnight from './Midnight'
import {Safety} from './Safety'
import type {Room} from './protocol'
import './tv-receiver.css'

const TvStage=lazy(()=>import('./TvStage'))

const key='taptrum-tv'
function stored(){
  try{return sessionStorage.getItem(key)??''}catch{return ''}
}

type OpenReply={ok:boolean;token:string;code?:string;linked?:boolean;error?:string}
function PairScreen({code}:{code:string}){
  const {origin,checking}=useRoomOrigin()
  useEffect(()=>sendTvCode(code),[code])
  return <main className="pair-screen">
    <div>
      <img className="pair-brand" alt="Taptrum" src="/wordmark.svg" width="534" height="118"/>
      <h1>Play on TV</h1>
      <p>{origin||checking?'Scan with your phone to host a game.':'Open Taptrum on your phone to host a game.'}</p>
      <p>Already hosting? Tap <strong><Cast/> Play on TV</strong> on your phone and enter these digits.</p>
      <div className="pair-digits" role="group" aria-label="TV code">{code.slice(0,3)} {code.slice(3)}</div>
    </div>
    {origin?<QRCodeSVG value={origin+'/#tv='+code} marginSize={4} size={600} level="M" fgColor="#101012" title="Scan to host on this TV"/>:
      checking&&<span className="tv-qr-space" aria-hidden="true"/>}
  </main>
}

export default function TvReceiver({socket}:{socket:Socket}){
  const token=useRef(stored())
  const [room,view]=useState<Room>()
  const [code,setCode]=useState('')
  const [error,warn]=useState('')
  const [visible,reveal]=useState(true)
  const [full,setFull]=useState(false)
  const enabled=useSyncExternalStore(sound.onChange,sound.isEnabled)
  useWakeLock(true)
  useEffect(()=>{
    document.title='Taptrum TV'
    let previous:Room|undefined
    const save=(value:string)=>{
      token.current=value
      try{
        if(value)sessionStorage.setItem(key,value)
        else sessionStorage.removeItem(key)
      }catch{ /* In-memory reconnect still works. */ }
    }
    const pair=()=>{
      warn('')
      socket.timeout(7500).emit('tv:open',{token:token.current},(err:Error|null,reply?:OpenReply)=>{
        if(err||!reply?.ok)return warn(reply?.error||'Couldn’t open the TV. Refresh to try again.')
        save(reply.token)
        if(!reply.linked){view(undefined);setCode(reply.code??'')}
      })
    }
    const show=(next:Room)=>{
      receiveRoom(socket,next)
      if(next.phase==='lobby'&&next.players.length>(previous?.players.length??0))sound.play('join')
      if(previous&&next.phase!=='lobby'&&(next.phase!==previous.phase||previous.round!==next.round||
          next.tiebreak?.stage!==previous.tiebreak?.stage)){
        if(next.phase==='final')playFinal(next)
        else sound.play(next.phase==='intro'?'ready':next.phase)
      }
      previous=next
      warn('')
      view(next)
      setCode('')
    }
    const reset=()=>{
      save('')
      previous=undefined
      view(undefined)
      setCode('')
      if(socket.connected)pair()
    }
    const offline=()=>{setCode('');warn('Reconnecting to Taptrum…')}
    socket.on('connect',pair).on('connect_error',offline).on('disconnect',offline)
      .on('state',show).on('closed',reset).on('tv:code',setCode)
    socket.connect()
    // Most TVs allow sound right away. Browsers that don't wait for a key or a tap.
    sound.unlock()
    document.addEventListener('pointerdown',sound.unlock)
    document.addEventListener('keydown',sound.unlock)
    const expanded=()=>setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange',expanded)
    return ()=>{
      document.removeEventListener('pointerdown',sound.unlock)
      document.removeEventListener('keydown',sound.unlock)
      document.removeEventListener('fullscreenchange',expanded)
      socket.removeAllListeners().disconnect()
    }
  },[socket])
  useEffect(()=>{
    if(!room?.code)return
    let timer:number
    const discover=()=>{
      reveal(true)
      clearTimeout(timer)
      timer=window.setTimeout(()=>reveal(false),3000)
    }
    discover()
    // A touch can dispatch its compatibility click to the element that is
    // under the finger *after* pointerup. Wait for that click to finish
    // before putting a control such as Disconnect under the same finger.
    const hover=(event:PointerEvent)=>{if(event.pointerType!=='touch')discover()}
    window.addEventListener('pointermove',hover)
    window.addEventListener('click',discover)
    window.addEventListener('keydown',discover)
    return ()=>{
      clearTimeout(timer)
      window.removeEventListener('pointermove',hover)
      window.removeEventListener('click',discover)
      window.removeEventListener('keydown',discover)
    }
  },[room?.code])
  const fullscreen=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{warn('Fullscreen isn’t available on this screen.')}
  }
  return <div className={'app tv-receiver'+(room?' in-room theme-'+room.game:'')}
    style={{'--accent':room?games[room.game].color:'#d2ff54'} as React.CSSProperties}>
    <nav aria-label="TV controls" className={'tv-toolbar'+(room&&!visible?' fade':'')}>
      <button className="icon" aria-label={enabled?'Mute sound':'Enable sound'} onClick={()=>sound.toggle()}>{enabled?<Volume2/>:<VolumeX/>}</button>
      {room&&<BackgroundMusic room={room}/>}
      {document.fullscreenEnabled&&<button className="icon" aria-label={full?'Exit fullscreen':'Enter fullscreen'}
        onClick={fullscreen}>{full?<Minimize/>:<Maximize/>}</button>}
      {room&&<button className="icon" aria-label="Disconnect TV" title="Disconnect TV"
        onClick={()=>socket.timeout(7000).emit('tv:stop',{},(err:Error|null,reply?:{ok:boolean})=>{
          if(err||!reply?.ok)warn('Couldn’t disconnect. Try again.')
        })}><MonitorOff/></button>}
    </nav>
    {room&&<Midnight tv/>}
    {room&&<DeliveryStatus socket={socket} busy={false} offline={false} hidden/>}
    {room?<Safety socket={socket} step={[room.phase,room.gameInstance,room.round,room.stage].join()}>
      <Suspense fallback={<main className="loading" role="status">Opening room…</main>}>
        <TvStage room={room} socket={socket}/>
      </Suspense>
    </Safety>:code?<PairScreen code={code}/>:!error&&<main className="loading">Opening TV…</main>}
    {error&&<div className="toast" role="status">{error}</div>}
  </div>
}
