import {useEffect,useRef,useState} from 'react'
import {Cast,Check,Copy,ExternalLink,MonitorCheck,MonitorOff,Music,QrCode,ScreenShare,ShieldCheck,Tv} from 'lucide-react'
import type {Socket} from 'socket.io-client'
import {Modal,ModalTitle} from './Dialog'
import {displayRequest,tvChannel,type DisplayConnection} from './presentation'
import {useRoomOrigin} from './useRoomOrigin'
import type {Room} from './protocol'
import {ScanButton} from './ScanButton'
import {codeEntry,roomCode,tvCode} from './scanCode'
import './cast.css'

type Props={
  socket:Socket;room:Room|null;notify:(message:string)=>void;onPending:(value:boolean)=>void
  music:(on:boolean)=>void;create:(code:string,failed:(reason:string)=>void)=>void
  changing:boolean;invite:(enabled:boolean,failed:(reason:string)=>void)=>void
  incoming?:string;received:()=>void;join:(code:string)=>void
}
type Reply={ok:boolean;error?:string}

function scanned(){
  return location.hash.match(/^#tv=(\d{6})$/)?.[1]??''
}

function TvAddress(){
  const {origin}=useRoomOrigin()
  const [copied,mark]=useState(false)
  const url=(origin||location.origin)+'/tv'
  return <div className="tv-address">
    <strong>{url.replace(/^https?:\/\//,'')}</strong>
    {navigator.clipboard&&<button className="icon" aria-label="Copy TV address" title="Copy TV address" onClick={async()=>{
      try{await navigator.clipboard.writeText(url);mark(true)}catch{
        const selection=window.getSelection()
        const text=document.querySelector('.tv-address strong')
        if(text&&selection)selection.selectAllChildren(text)
      }
    }}>{copied?<Check/>:<Copy/>}</button>}
  </div>
}

export default function TvButton({socket,room,notify,onPending,music,create,changing,invite,incoming,received,join}:Props){
  const [channel]=useState(tvChannel)
  const [tabCode,fromTab]=useState('')
  const [scan,setScan]=useState(scanned)
  const [code,edit]=useState(scan)
  const [open,show]=useState(!!code)
  const [pending,prepare]=useState('')
  const [error,warn]=useState('')
  const [busy,wait]=useState(false)
  const [request]=useState(()=>location.protocol==='https:'?displayRequest():undefined)
  const [available,offer]=useState(false)
  const [display,setDisplay]=useState<DisplayConnection>()
  const linked=!!room?.tvConnected
  const away=linked&&!!room?.tvAway
  const connected=linked&&!away
  const wasConnected=useRef(linked)
  const alert=useRef<HTMLParagraphElement>(null)
  const openRoom=room?undefined:(value:string)=>{
    prepare('')
    edit('')
    warn('')
    show(false)
    join(value)
  }
  useEffect(()=>{
    if(!incoming)return
    prepare('')
    setScan(incoming)
    edit(incoming)
    warn('')
    show(true)
    received()
  },[incoming,received])
  useEffect(()=>{
    onPending(!!pending)
    return ()=>onPending(false)
  },[pending,onPending])
  useEffect(()=>{
    if(error&&open)alert.current?.scrollIntoView({block:'nearest'})
  },[error,open])
  useEffect(()=>{
    if(scanned())history.replaceState(history.state,'',location.pathname+location.search)
  },[])
  useEffect(()=>{
    if(!open||connected||!channel)return
    try{
      const listener=new BroadcastChannel(channel)
      listener.onmessage=({data})=>{
        if(typeof data==='string'&&/^\d{6}$/.test(data)){
          fromTab(data)
          edit(data)
          warn('')
        }
      }
      return ()=>listener.close()
    }catch{ /* Manual pairing remains available. */ }
  },[open,connected,channel])
  useEffect(()=>{
    if(!request||!open||connected)return
    let disposed=false
    let release:(()=>void)|undefined
    request.getAvailability().then(status=>{
      if(disposed)return
      const update=()=>offer(status.value)
      update()
      status.addEventListener('change',update)
      release=()=>status.removeEventListener('change',update)
    }).catch(()=>offer(false))
    return ()=>{disposed=true;release?.()}
  },[request,open,connected])
  useEffect(()=>{
    if(!display)return
    const read=(event:Event)=>{
      const value=(event as MessageEvent).data
      if(typeof value==='string'&&/^taptrum:\d{6}$/.test(value)){
        edit(value.slice(-6))
        warn('')
      }
    }
    const ask=()=>{if(display.state==='connected')display.send('taptrum?')}
    const clear=()=>setDisplay(undefined)
    display.addEventListener('message',read)
    display.addEventListener('connect',ask)
    display.addEventListener('close',clear)
    display.addEventListener('terminate',clear)
    ask()
    return ()=>{
      display.removeEventListener('message',read)
      display.removeEventListener('connect',ask)
      display.removeEventListener('close',clear)
      display.removeEventListener('terminate',clear)
    }
  },[display])
  useEffect(()=>{
    if(linked&&!wasConnected.current){
      show(false)
      wait(false)
      edit('')
      if(room?.phase!=='lobby')notify('TV connected. Control the game here.')
    }else if(!linked&&wasConnected.current&&room){
      notify('TV disconnected. Your room is still open.')
    }
    wasConnected.current=linked
  },[linked,room,notify])
  function submit(pin?:string){
    warn('')
    wait(true)
    socket.timeout(7000).emit(pin?'tv:pair':'tv:stop',pin?{code:pin}:{},(err:Error|null,reply?:Reply)=>{
      wait(false)
      if(err||!reply?.ok){
        warn(reply?.error||'Couldn’t reach the TV. Check your connection and try again.')
        show(true)
      }else{
        show(false)
        edit('')
        if(!pin&&display?.state==='connected')display.terminate()
      }
    })
  }
  useEffect(()=>{
    if(pending&&room){
      prepare('')
      if(!connected)submit(pending)
    }
  },[pending,room,connected])
  useEffect(()=>{
    if(!pending)return
    const expiry=window.setTimeout(()=>{prepare('');edit('');notify('TV code expired. Check your TV for new digits.')},300000)
    return ()=>window.clearTimeout(expiry)
  },[pending,notify])
  const prefilled=!!code&&(code===scan||code===tabCode||!!display)&&!error
  const title=connected?'TV connected':away?'TV reconnecting…':pending?'TV code saved':'Play on TV'
  const problem=error&&<p ref={alert} id="cast-error" role="alert" className="form-error">{error}</p>
  return <>
    <button className={'icon cast-button'+(connected||pending?' active':away?' away':'')} aria-haspopup="dialog"
      aria-label={title} title={title} onClick={()=>{warn('');show(true)}}>
      {connected?<MonitorCheck/>:<Cast/>}<span>{title}</span>
    </button>
    {open&&<Modal close={()=>show(false)} className="cast-dialog">
      <ModalTitle>{connected?'TV connected':away?'TV reconnecting…':'Play on TV'}</ModalTitle>
      {away&&<p className="cast-away" role="status">Your TV went quiet. It comes back by itself if its page is still open, or you can connect it again here.</p>}
      {connected?<div className="linked-tv">
        <MonitorCheck/>
        <strong>Room {room?.code}</strong>
        <p aria-live="polite">{room?.tvInvite==='showing'?'The join code is on TV. It closes automatically when play resumes.':
          'Everyone can see the game and scores. Your controls and private cards stay here.'}</p>
        {problem}
        {room?.tvInvite&&<button className="secondary tv-zoom" disabled={busy||changing}
          onClick={()=>{warn('');invite(room.tvInvite!=='showing',warn)}}>
          <QrCode/>{room.tvInvite==='showing'?'Hide large QR code':'Enlarge QR on TV'}</button>}
        <button className="secondary tv-music" onClick={()=>music(!room?.music)}>
          <Music/>{room?.music?'Turn off background music':'Play background music'}</button>
        <button className="secondary" disabled={busy} onClick={()=>submit()}><MonitorOff/>Disconnect TV</button>
      </div>:<>
        {prefilled?<>
          <p>Check that these digits match your TV. {room?'Your current game will appear there.':'Start a room and play on this phone. Friends scan the TV to join.'}</p>
          {code===tabCode&&<p className="cast-existing">Cast the TV tab only. Keep this tab open to run the game.</p>}
          {!room&&scan&&<p className="cast-existing">Already hosting? Enter these digits in your original room.</p>}
        </>:<>
          <p>Open this address in your TV’s browser or on a laptop connected to the TV.</p>
          <TvAddress/>
        </>}
        <form onSubmit={event=>{
          event.preventDefault()
          if(busy||!tvCode(code))return
          if(room)return submit(code)
          prepare('')
          wait(true)
          warn('')
          create(code,reason=>{
            wait(false)
            warn(reason)
            show(true)
          })
        }}>
          <label htmlFor="tv-code">{prefilled?'TV code':'Enter the 6 digits shown on the TV'}</label>
          <div className="code-row tv-entry">
          <input id="tv-code" type="text" inputMode="numeric" placeholder="000000" autoComplete="off" readOnly={busy}
            aria-invalid={!!error} aria-describedby={error?'cast-error':undefined}
            onFocus={event=>event.currentTarget.select()}
            value={code} onChange={event=>{
              const result=codeEntry(event.target.value,'tv')
              edit(result.value)
              warn(result.problem)
            }}/>
          <ScanButton kind="tv" busy={busy} switchTo={openRoom} accept={value=>{setScan(value);edit(value);warn('')}}/>
          </div>
          {openRoom&&roomCode(code)?<p ref={alert} id="cast-error" role="status" className="form-error">
            That’s a room code. <button className="code-switch" type="button" disabled={busy} onClick={()=>openRoom(code)}>Open Join room</button>
          </p>:problem||<p className="tv-privacy"><ShieldCheck/>Only the shared game appears on TV.</p>}
          <button className="primary" disabled={busy||!tvCode(code)}>
            <Cast/>{busy?'Connecting…':room?'Connect TV':'Host & play on TV'}
          </button>
          {!room&&tvCode(code)&&!error&&<button type="button" className="text-button later-tv" disabled={busy}
            onClick={()=>{prepare(code);show(false)}}>Choose a game first</button>}
        </form>
        {pending&&<button className="text-button forget-tv" onClick={()=>{prepare('');edit('');show(false)}}>Forget TV code</button>}
        {!prefilled&&<>
          {available&&request&&!display&&<button className="secondary choose-display" onClick={async()=>{
            try{setDisplay(await request.start())}catch{warn('No display selected. You can still use the TV address above.')}
          }}><ScreenShare/>Choose a nearby display</button>}
          <details className="tv-help">
            <summary><Tv/>Casting from a computer</summary>
            <p>Open the TV tab below. In desktop Chrome, choose <b>Cast</b> from the browser menu and share just that tab. On a Mac, use AirPlay as a separate display and move the TV tab there.</p>
            <p>Return here to confirm the digits. Sharing your whole screen could reveal your cards.</p>
          </details>
          <div className="tv-links">
            <a className="tv-tab" href={channel?'/tv#display='+channel:'/tv'} target="_blank" rel="noopener noreferrer">Open TV tab<ExternalLink/></a>
            {!room&&<a className="tv-tab" href="/tv">Use this screen as TV</a>}
          </div>
        </>}
      </>}
    </Modal>}
  </>
}
