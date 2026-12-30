import { cloudSocket } from './cloud'
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { io } from 'socket.io-client'
import { CircleHelp, ExternalLink, LogOut, Maximize, Minimize, ScanLine, Volume2, VolumeX, X } from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {AlbumProvider,MyPosters} from './Album'
import {DeliveryStatus} from './DeliveryStatus'
import {Remote} from './Remote'
import TvButton from './TvButton'
import HeaderTools from './HeaderTools'
import RoomControls from './RoomControls'
import ErrandButton from './Errands'
import { TakeOver } from './Handoff'
import {Invite,Reserved} from './Arrivals'
import { HowTo, Join } from './Home'
import { games } from './games'
import {syncPreview} from './previewLinks'
import { rememberGame, rememberQuestion, historyForRoom, savePlayed, restore, store } from './preferences'
import type { LaunchOptions } from './discovery'
import { currentSeat, seatMoved, forgetPlayer, forgetSeat, rememberPlayer, saveSeat, finishJoin, joinAttempt } from './seats'
import { useWakeLock } from './useWakeLock'
import {clearSongs} from './music/localClips'
import { retireDraft } from './play/useDraft'
import * as sound from './sound'
import type { Action, Room, Ack, Reservation } from './protocol'
import './style.css'
import './room.css'
import './lobby.css'
import './library.css'
// Keep both small control styles in the shell so the browser doesn't have
// to wait for a second stylesheet request before showing the game shelf.
import './picker.css'
import './filter-games.css'

const socket = import.meta.env.VITE_TRANSPORT === 'cloud' ? cloudSocket() : io({autoConnect:false})
const TvReceiver=lazy(()=>import('./TvReceiver'))
const SharedDisplay=lazy(()=>import('./TvStage'))
const loadLibrary=()=>import('./Library')
const television=import.meta.env.VITE_TRANSPORT!=='cloud' && /^\/tv\/?$/.test(location.pathname)
const loadLobby=()=>import('./Lobby')
const loadStage=()=>import('./Room')
// If a weak connection outlasts the one automatic reload, keep the room
// shell mounted and provide a deliberate way back into the saved seat.
const roomUnavailable={default:()=> <main className="loading">
  <p role="alert">Couldn’t load this room.</p>
  <button className="primary" onClick={()=>location.reload()}>Reload room</button>
</main>}
const Lobby=lazy(async()=>await loadLobby().catch(()=>undefined)??roomUnavailable)
const Stage=lazy(async()=>await loadStage().catch(()=>undefined)??roomUnavailable)
// The build validates the key against the selected environment. Never mount
// Clerk on another host, including a LAN address used to join a local game.
declare const __CLERK_ORIGIN__: string | null
const Account = import.meta.env.VITE_ACCOUNTS_ENABLED === 'true'
  && (__CLERK_ORIGIN__ === null
    ? import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.startsWith(import.meta.env.PROD ? 'pk_live_' : 'pk_test_')
    : location.origin === __CLERK_ORIGIN__)
  ? lazy<React.ComponentType>(()=>import('./Account').catch(()=>({default:()=>null})))
  : null

// A room can outlive the site version its host opened. Refresh once if the
// old chunks disappeared during a release. The tab retains its seat.
window.addEventListener('vite:preloadError',event=>{
  try{
    const key='taptrum-reloaded'
    if(Date.now()-Number(sessionStorage.getItem(key)??0)<60000)return
    sessionStorage.setItem(key,String(Date.now()))
    event.preventDefault()
    location.reload()
  }catch{}
})
let joinCode = (new URLSearchParams(location.search).get('join')??'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4)
type Panel = 'join'|'otherRoom'|'playHere'|'help'|'exit'|'lobby'|null

// Keep the header interactive while the rest of the library loads. Hosts
// usually have its modules in cache by this point from the HTTP preload.
function Browse(props:React.ComponentProps<typeof import('./Library').default>){
  const [Library,ready]=useState<typeof import('./Library').default>()
  const [failed,fail]=useState(false)
  useEffect(()=>{
    loadLibrary().then(mod=>ready(()=>mod.default),()=>fail(true))
  },[])
  if(Library)return <Library {...props}/>
  if(failed)return <main className="loading">
    <p>Couldn’t load the games.</p>
    <button className="secondary" onClick={()=>location.reload()}>Reload games</button>
  </main>
  return <main className="loading" role="status">Loading games…</main>
}

function App(){
  const [searchSlot,setSearchSlot]=useState<HTMLDivElement|null>(null)
  const [tvPending,setTvPending]=useState(false)
  const [homeVersion,resetHome]=useState(0)
  const [room,setRoom] = useState<Room|null>(null)
  const [reservation,reserve]=useState<Reservation|null>(null)
  const [panel,setPanel] = useState<Panel>(joinCode&&!currentSeat()?'join':null)
  const sfx = useSyncExternalStore(sound.onChange,sound.isEnabled)
  const [full,setFull] = useState(false)
  const [offline,setOffline] = useState(false)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [restoring,setRestoring] = useState(!!currentSeat())
  const last = useRef<Room|null>(null)
  const active = useRef(false)
  const host = !room?.watchOnly&&(room?.me==='host'||room?.hosting)
  const seated=room??reservation
  const betweenSightings=room?.game==='spotted'&&room.phase==='play'&&room.me!=='host'
  useWakeLock((!!reservation&&!reservation.resting)||!!room&&!betweenSightings&&(host||room.watchOnly||room.phase==='play'||room.phase==='reveal'||room.remote===room.me))
  // Prepare play while guests assemble so the clock never waits on game art.
  useEffect(()=>{
    if(room?.phase==='lobby')void loadStage().catch(()=>{})
  },[room?.phase])

  function show(next:Panel){
    setError('')
    setPanel(next)
    if(!next && joinCode) {
      history.replaceState(null,'','/')
      joinCode=''
    }
  }
  useEffect(()=>{
    if(!notice) return
    const handle = window.setTimeout(()=>setNotice(''),4200)
    return ()=>window.clearTimeout(handle)
  },[notice])
  function action(data:Action, done?:(ack:Ack)=>void){
    if(active.current) return
    const entering=data.type==='create'||data.type==='join'||data.type==='resume'
    // The library can paint before the first handshake. Socket.IO buffers a
    // single entry request until connected, with the same 8s expiry below.
    // Never queue gameplay moves or compete with an existing seat's resume.
    const connecting=!socket.connected
    if(connecting&&(!entering||!socket.active||currentSeat())){
      setNotice('Connecting to Taptrum. Try again in a moment.')
      return
    }
    if(room?.position && !['leave','end','resume','join','create'].includes(data.type)){
      data={...data,position:room.position}
    }
    if(data.type==='answer' && room?.stage) data={...data,stage:room.stage}
    if(data.type==='start' && room?.game==='draw') data={...data,chooseWord:room.chooseWord!==false}
    if(data.type==='join')data={...data,attempt:joinAttempt(data.code,data.name)}
    if(entering)void loadLobby().catch(()=>{})
    active.current=true
    setBusy(true)
    setError('')
    setNotice(connecting?'Connecting to Taptrum…':'')
    socket.timeout(8000).emit('action',data,(err:Error|null,result:Ack)=>{
      setBusy(false)
      active.current=false
      if(connecting)setNotice('')
      if(err){
        setNotice('Couldn’t reach the room. Please try again.')
        if(socket.connected) socket.disconnect().connect()
        return
      }
      if(data.type==='join')finishJoin()
      if(!result.ok){
        const reason = result.error??'Couldn’t complete that action.'
        if(data.type==='resume'){
          forgetPlayer(data.token)
          if(offerRejoin(reason,data.code))return
          if(!currentSeat()||(!last.current&&joinCode)){
            forgetSeat()
            setRestoring(false)
            setPanel('join')
            setError(data.code===joinCode||!joinCode?'That seat has expired. Enter a name to join again.':'')
          }else clearRoom(reason)
        }
        else if(data.type==='join'||data.type==='playHere') setError(reason)
        else setNotice(reason)
        return
      }
      if(data.type==='join'||data.type==='playHere'||data.type==='profile'){
        store('name',data.name)
        store('avatar',data.type!=='profile'&&data.autoAvatar?null:data.avatar)
      }
      const otherInvite=data.type==='resume'&&currentSeat()?.token===data.token&&joinCode&&joinCode!==data.code
      if(result.token&&result.code) saveSeat({code:result.code,token:result.token})
      // The join acknowledgement can arrive one frame before the room.
      // Don't mount and download the entire library between those events.
      if(data.type==='join'&&!last.current)setRestoring(true)
      if(data.type==='create')syncPreview()
      // Reconnect this tab first. A different invitation must never discard
      // the only credentials that can control a live room.
      if(otherInvite)show('otherRoom')
      else if(data.type!=='answer')show(null)
      done?.(result)
    })
  }
  function offerRejoin(reason:string,code?:string){
    if(!code||reason!=='Your seat is no longer available.'||(joinCode&&joinCode!==code))return false
    // Keep a still-open room within reach after a seat times out.
    // Require a fresh submit, and preserve any different invitation.
    clearRoom('')
    joinCode=code
    history.replaceState(null,'','/?join='+joinCode)
    setRestoring(false)
    setPanel('join')
    setError('Your old spot is no longer available. Join again to get a new one.')
    return true
  }
  function clearRoom(reason:string){
    clearSongs()
    if(!currentSeat()&&!last.current)return
    forgetSeat()
    retireDraft()
    setRestoring(false)
    last.current=null
    setRoom(null)
    reserve(null)
    show(null)
    if(reason!=='You left the room.') setNotice(reason)
  }
  useEffect(()=>{
    const onFull = ()=>setFull(!!document.fullscreenElement)
    const moved=()=>{
      if(!seatMoved())return false
      clearRoom('This seat is open in another tab.')
      return true
    }
    const onStorage=(event:StorageEvent)=>{
      if(event.key==='taptrum-last-player'&&moved())socket.disconnect().connect()
    }
    const onConnect = ()=>{
      setOffline(false)
      if(moved())return
      const seat = currentSeat()
      if(seat) action({type:'resume',code:seat.code,token:seat.token})
    }
    const onDisconnect = ()=>setOffline(true)
    const onState = (next:Room|Reservation)=>{
      // A confirmed live update also clears an inaccurate device signal.
      setOffline(false)
      retireDraft(next.phase==='waiting'?undefined:next)
      if(next.phase==='waiting'){
        last.current=null
        rememberPlayer(next)
        reserve(next)
        setRoom(null)
        setRestoring(false)
        return
      }
      next.receivedAt=Date.now()
      reserve(null)
      const prev = last.current
      if(next.hosting&&prev&&!prev.hosting&&prev.me!=='host'){
        const credentials=currentSeat()
        if(credentials){
          forgetPlayer(credentials.token)
          saveSeat({code:credentials.code,token:credentials.token})
        }
        show(null)
        setNotice('You’re now hosting room '+next.code+'.')
      }
      if((prev?.me==='host'||prev?.hosting)&&!prev.watchOnly&&!next.hosting&&(next.watchOnly||next.me!=='host')){
        clearSongs()
        show(null)
        const name=next.players.find(p=>p.id===next.remote)?.name
        if(name)setNotice(name+' is now hosting.')
      }
      if(next.phase==='play'&&next.buzzer&&prev?.buzzer&&prev.gameInstance===next.gameInstance){
        const current=next.buzzer.entries.find(e=>!e.result)?.id
        const old=prev.buzzer.entries.find(e=>!e.result)?.id
        const speaker=next.me==='host'||next.hosting
        if(next.buzzer.state==='open'&&current&&current!==old&&(speaker||next.me===current))sound.play('buzz')
        if(speaker&&next.buzzer.state==='closed'&&prev.buzzer.state==='open'&&
          next.buzzer.entries.some(e=>e.result==='correct'))sound.play('correct')
      }
      if(prev?.pausedMs && next.phase==='play'&&!next.pausedMs)sound.play('ready')
      if(prev?.phase!==next.phase || prev.round!==next.round || prev.gameInstance!==next.gameInstance){
        window.scrollTo(0,0)
        if(next.phase==='reveal' && next.me!=='host' && next.game!=='bank'){
          const player=next.players.find(p=>p.id===next.me)
          sound.play(player?.gain?'correct':'reveal')
        }else if(next.phase!=='lobby') sound.play(next.phase)
      }
      if(next.phase==='lobby' && next.players.length>(prev?.players.length??0)){
        const ready=!next.unpicked&&next.players.filter(p=>p.connected&&!p.resting).length===games[next.game].min
        sound.play(ready?'ready':'join')
      }
      const newStep=(prev?.stage==='chooseWord'&&next.stage!==prev.stage)||(next.stage==='debate'&&prev?.stage!==next.stage)||
        (next.stage&&prev?.stage&&prev.stage!==next.stage)||
        (next.shop&&prev?.shop&&next.shop.pick!==prev.shop.pick)
      if(next.phase==='play' && newStep && next.round===prev?.round) {
        window.scrollTo(0,0)
        sound.play('ready')
      }
      if(next.phase==='play'&&next.gameInstance!==prev?.gameInstance)rememberGame(next.game)
      if(next.me==='host'||next.hosting){
        savePlayed(next.history)
      }else{
        rememberPlayer(next)
        rememberQuestion(next)
      }
      last.current=next
      setRoom(next)
      setRestoring(false)
    }
    socket.on('connect',onConnect).on('disconnect',onDisconnect).on('connect_error',onDisconnect)
      .on('state',onState).on('closed',(reason:string)=>{
        if(!offerRejoin(reason,currentSeat()?.code))clearRoom(reason)
      })
    socket.connect()
    document.addEventListener('fullscreenchange',onFull)
    document.addEventListener('pointerdown',sound.unlock)
    const onVisible = ()=>{
      if(document.hidden)return
      if(moved())socket.disconnect()
      if(!socket.connected)socket.connect()
    }
    const onOffline=()=>{if(currentSeat())setOffline(true)}
    const onOnline=()=>{
      if(socket.connected)setOffline(false)
      if(document.hidden||!currentSeat()||socket.connected||active.current)return
      // Reset an exponential retry delay when the phone regains service.
      socket.disconnect().connect()
    }
    window.addEventListener('offline',onOffline)
    window.addEventListener('online',onOnline)
    window.addEventListener('storage',onStorage)
    document.addEventListener('visibilitychange',onVisible)
    return ()=>{
      document.removeEventListener('fullscreenchange',onFull)
      document.removeEventListener('pointerdown',sound.unlock)
      document.removeEventListener('visibilitychange',onVisible)
      window.removeEventListener('storage',onStorage)
      window.removeEventListener('offline',onOffline)
      window.removeEventListener('online',onOnline)
      socket.removeAllListeners().disconnect()
    }
  },[])
  const expand = async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {setNotice('Full screen isn’t available in this browser.')}
  }
  const goHome = ()=>{
    if(seated)return show('exit')
    show(null)
    if(!panel){resetHome(v=>v+1);window.scrollTo(0,0)}
  }
  const exitText = host?'End room':'Leave room'

  if(panel==='join'&&joinCode&&!seated)return <div className="app invite-entry">
    <header className="site-header"><div className="shell topbar">
      <button className="brand" aria-label="Taptrum home" onClick={goHome}><img alt="" src="/taptrum.svg"/>Taptrum</button>
      <button className="icon" onClick={goHome} aria-label="Close"><X/></button>
    </div></header>
    <main className="invite-sheet">
      <Join linked error={error} clearError={()=>setError('')} initialCode={joinCode} busy={busy} onSubmit={action}/>
      {(offline||notice)&&<p className="form-error" role="status">{offline?'Reconnecting…':notice}</p>}
    </main>
  </div>

  function create(game:Room['game'],options?:LaunchOptions,unpicked=false){
    const saved=restore<number|null>('avatar',null)
    const avatar=saved!==null&&Number.isInteger(saved)&&saved>=0&&saved<12?saved:null
    const profile=options?.playHere?{name:restore('name','Host'),avatar:avatar??0,autoAvatar:avatar===null}:{}
    action({type:'create',game,options,unpicked,...profile,history:historyForRoom()})
  }
  const accent=seated&&!room?.unpicked?games[seated.game].color:'#d2ff54'
  if(room?.watchOnly)return <div style={{'--accent':accent} as React.CSSProperties} className="app in-room tv-receiver">
    <div className="tv-toolbar display-mode">
      <span>{offline?'Reconnecting…':'Display only'}</span>
      <button className="icon" aria-label="Leave display" onClick={()=>action({type:'leave'})} disabled={busy}><LogOut/></button>
    </div>
    <Suspense fallback={<main className="loading">Opening display…</main>}>
      <SharedDisplay room={room} socket={socket}/>
    </Suspense>
  </div>
  return <div style={{'--accent':accent} as React.CSSProperties} className={'app '+(seated?'in-room theme-'+seated.game:'')} onClickCapture={e=>{
    if((e.target as HTMLElement).closest('button:not(.mute)')) {sound.unlock();sound.play('tap')}
  }}>
    <header className={'site-header'+(!seated&&!restoring?' library-header':'')}><div className="shell topbar">
      <button className="brand" aria-label="Taptrum home" onClick={goHome}><img alt="" src="/taptrum.svg"/>Taptrum</button>
      {!seated&&!restoring&&<div className="search-slot" ref={setSearchSlot}/>}
      <nav aria-label="Game controls">
        {host&&room&&!room.locked&&!room.sharedPhone&&room.phase!=='lobby'&&(!room.hosting||room.phase==='final')&&<Invite room={room}/>}
        {room&&(room.phase==='play'||room.phase==='reveal')&&<Remote key={room.position} room={room} action={action} busy={busy||offline} back={()=>show('lobby')}/>}
        {import.meta.env.VITE_TRANSPORT!=='cloud'&&!restoring&&(!seated||host)&&
          <TvButton socket={socket} room={room} notify={setNotice} onPending={setTvPending}/>}
        {host&&room&&!room.sharedPhone&&<RoomControls room={room} action={action} busy={busy||offline}/>}
        <HeaderTools compact={(!seated&&!restoring)||!!host||!!room?.errands}>
          <button className="head-help" onClick={()=>show('help')} aria-label="How to play" title="How to play"><CircleHelp/><span>How to play</span></button>
          {room?.errands&&<ErrandButton compact room={room} action={action} busy={busy||offline}/>}
          <button className="icon mute" onClick={()=>sound.toggle()} aria-label={sfx?'Mute sound':'Enable sound'} title={sfx?'Mute sound':'Enable sound'}>{sfx?<Volume2/>:<VolumeX/>}<span>{sfx?'Mute sound':'Enable sound'}</span></button>
          {document.fullscreenEnabled&&<button className="icon expand" onClick={expand} aria-label={full?'Exit fullscreen':'Enter fullscreen'} title={full?'Exit fullscreen':'Enter fullscreen'}>{full?<Minimize/>:<Maximize/>}<span>{full?'Exit fullscreen':'Enter fullscreen'}</span></button>}
          {!seated&&<MyPosters/>}
          {Account&&!seated&&!restoring&&<Suspense fallback={null}><Account/></Suspense>}
        </HeaderTools>
        {!seated&&<button className="primary join-button" onClick={()=>show('join')}><ScanLine/>Join room</button>}
        {seated&&<button className="head-exit" onClick={goHome} aria-label={exitText}><LogOut/><span>{exitText}</span></button>}
      </nav>
    </div></header>
    {seated&&!panel&&<DeliveryStatus socket={socket} busy={busy} offline={offline}/>}
    {room?.hostOffer&&!host&&<TakeOver room={room} busy={busy||offline} action={action}/>}
    {reservation?<Reserved seat={reservation} leave={goHome}/>:!room ? restoring ? <main className="loading" role="status">Opening the room…</main> :
      <Browse key={homeVersion} tvPending={tvPending} searchSlot={searchSlot} busy={busy}
        choose={create} openLobby={options=>create('quiz',options,true)}/> :
      <Suspense fallback={<main className="loading" role="status">Opening {games[room.game].title}…</main>}>
        {room.phase==='lobby'?<Lobby room={room} action={action} busy={busy||offline} help={()=>show('help')} playHere={()=>show('playHere')}/> :
          <Stage room={room} socket={socket} action={action} busy={busy||offline} returnLobby={()=>show('lobby')}/>}
      </Suspense>}
    {panel&&(panel!=='otherRoom'||seated)&&<Modal close={()=>show(null)}>
      {panel==='otherRoom'&&seated&&<>
        <ModalTitle>Join room {joinCode}?</ModalTitle>
        <p>You’re {host?'hosting':'in'} room {seated.code} in this tab. Open the invite in a new tab to keep both rooms connected.</p>
        <div className="other-invite">
          <a className="primary" href={'/?join='+joinCode} target="_blank" rel="noopener noreferrer"
            onClick={()=>show(null)}>Open invite<ExternalLink/></a>
          <button className="secondary" onClick={()=>show(null)}>Stay in {seated.code}</button>
        </div>
      </>}
      {panel==='help'&&<HowTo game={room?.unpicked?undefined:room?.game} options={room??undefined}/>}
      {panel==='join'&&<Join error={error} clearError={()=>setError('')} initialCode={joinCode} busy={busy} onSubmit={action}/>}
      {panel==='playHere'&&room&&<Join hosting error={error} clearError={()=>setError('')} initialCode={room.code} busy={busy} onSubmit={action}/>}
      {seated&&(panel==='lobby'||panel==='exit')&&<>
        <ModalTitle>{panel==='lobby'?'Back to lobby?':exitText+'?'}</ModalTitle>
        <p>{panel==='lobby'?(room?.sharedPhone?'This ends the current game and clears the scores.':'This ends the current game. Everyone stays in the room and keeps their game night wins.'):reservation?'This gives up your spot in the next game.':host?'This closes the room for all players and clears the scores.':room?.unpicked?'You’ll give up your spot in this room.':'You’ll leave this '+games[seated.game].title+' room.'}</p>
        <div className="dialog-actions"><button className="secondary" onClick={()=>show(null)}>Cancel</button><button className="primary" disabled={busy} onClick={()=>action({type:panel==='lobby'?'lobby':host?'end':'leave'})}>{panel==='lobby'?'Back to lobby':exitText}</button></div>
      </>}
      {(offline||notice)&&<p className="form-error" role="status">{offline?'Reconnecting…':notice}</p>}
    </Modal>}
    {!panel && (offline?!seated:notice)&& <div className="toast" role="status">{offline?'Reconnecting…':notice}{!offline&&<button className="icon" aria-label="Dismiss" onClick={()=>setNotice('')}><X/></button>}</div>}
  </div>
}

createRoot(document.getElementById('root')!).render(<AlbumProvider>
  {television?<Suspense fallback={<main className="loading">Opening TV…</main>}><TvReceiver socket={socket}/></Suspense>:<App/>}
</AlbumProvider>)
