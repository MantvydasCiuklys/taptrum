import './olderBrowsers'
import {helpOlderBrowser} from './compat'
import {afterLoad,stored} from './pocket/register'
import {listenForInstall} from './install'
import { cloudSocket } from './cloud'
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { io } from 'socket.io-client'
import {retryQuickly} from './reconnect'
import {markSending} from './sending'
import { Accessibility, CircleHelp, ExternalLink, LogOut, Maximize, Minimize, ScanLine, Trophy, Users, Volume2, VolumeX, X } from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {AlbumProvider,MyPosters} from './Album'
import {DeliveryStatus} from './DeliveryStatus'
import {Safety} from './Safety'
import {surviveTranslation} from './translated'
import TvButton from './TvButton'
import HeaderTools from './HeaderTools'
import { TakeOver } from './Handoff'
import Midnight from './Midnight'
import {Toast} from './Toast'
import {ComingBack,HostAway,Invite,OpenRoom,PassOn,Reserved} from './Arrivals'
import { Join, type Arrival, type Return } from './Home'
import { games } from './games'
import {accountsAvailable,chosenGroup,returnToSaving,saver,seatCall,session,wasSaving} from './groups'
import {syncPreview} from './previewLinks'
import { familyRooms, rememberGame, rememberQuestion, historyForRoom, savePlayed, restore, store } from './preferences'
import type { LaunchOptions } from './discovery'
import { currentSeat, seatMoved, forgetPlayer, forgetSeat, recentSeats, rememberHost, rememberPlayer, saveSeat, finishJoin, joinAttempt } from './seats'
import { useWakeLock } from './useWakeLock'
import {prepared} from './prepared'
import {receiveRoom} from './roomClock'
import {clearSongs} from './music/localClips'
import { retireDraft } from './play/useDraft'
import * as sound from './sound'
import BackgroundMusic from './music/BackgroundMusic'
import {playFinal} from './finale'
import type { Action, Game, Room, Ack, Held, Reservation } from './protocol'
import './style.css'
// Shared by hosting controls, guest menus, room locks and paired displays.
import './host.css'
import './room.css'
import './lobby.css'
import './library.css'
import './farewell.css'

const socket = import.meta.env.VITE_TRANSPORT === 'cloud' ? cloudSocket() : retryQuickly(io({autoConnect:false}))
const TvReceiver=lazy(()=>import('./TvReceiver'))
const HowTo=lazy(()=>import('./HowTo'))
const DeviceControls=lazy(()=>import('./DeviceControls'))
const Presenter=lazy(()=>import('./Highlights'))
const GettingStarted=lazy(()=>import('./GettingStarted'))
const Remote=lazy(()=>import('./Remote').then(mod=>({default:mod.Remote})))
const RoomControls=lazy(()=>import('./RoomControls'))
const ErrandButton=lazy(()=>import('./Errands'))
const SharedDisplay=lazy(()=>import('./TvStage'))
const loadLibrary=()=>import('./Library')
const television=import.meta.env.VITE_TRANSPORT!=='cloud' && /^\/tv\/?$/.test(location.pathname)
if(!television){
  afterLoad()
  listenForInstall()
}
const {preload:loadLobby,useModule:useLobby}=prepared(()=>import('./Lobby'))
const {preload:loadStage,useModule:useStage}=prepared(()=>import('./Room'))
function Lobby(props:React.ComponentProps<typeof import('./Lobby').default>){
  const Screen=useLobby().default
  return <Screen {...props}/>
}
function Stage(props:React.ComponentProps<typeof import('./Room').default>){
  const Screen=useStage().default
  return <Screen {...props}/>
}

// People joining a game in progress may wait through several rounds.
// Fetch only the next screen while they type, and skip speculative
// downloads on metered connections or closed invites.
async function checkInvite(code:string):Promise<Arrival|undefined>{
  if(import.meta.env.VITE_TRANSPORT==='cloud')return
  const reply:Ack&{arrival?:Arrival}=await socket.timeout(8_000).emitWithAck('action',{type:'invited',code})
  if(reply.error?.startsWith('Room not found'))return 'missing'
  if((reply.arrival==='lobby'||reply.arrival==='live')&&
    !(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData){
    void (reply.arrival==='lobby'?loadLobby:loadStage)().catch(()=>{})
  }
  return reply.arrival
}
const Account = accountsAvailable
  ? lazy<React.ComponentType>(()=>import('./Account').catch(()=>({default:()=>null})))
  : null
const Tonight=lazy(()=>import('./Night').then(mod=>({default:mod.Tonight})))
// Rooms that close on a guest without a game night to look back on.
const sentHome:Record<string,string>={
  'The host ended the room.':'The host ended the room',
  'The host removed you from the room.':'The host removed you from the room',
  'This room expired.':'This room has closed',
}
const Farewell=lazy(()=>import('./Farewell'))
const SaveGroup=lazy(()=>import('./SaveGroup'))

// Never silently shorten a broken invite to a different, valid room.
const invites=new URLSearchParams(location.search).getAll('join')
const invalidInvite=invites.length>0&&(invites.length!==1||!/^[A-Za-z]{4}$/.test(invites[0])||location.hash.startsWith('#tv='))
const joinShortcut=invalidInvite||(location.pathname==='/'&&location.search==='?action=join')
if(joinShortcut)history.replaceState(history.state,'','/')
let joinCode=invalidInvite?'':invites[0]?.toUpperCase()??''
type Panel = 'join'|'otherRoom'|'playHere'|'help'|'device'|'exit'|'lobby'|'recap'|null

const Browse=lazy(loadLibrary)

function OfflineNotice(){
  const [available,update]=useState(false)
  useEffect(()=>{
    const delay=window.setTimeout(()=>void stored().then(update),1600)
    return ()=>window.clearTimeout(delay)
  },[])
  return <>Reconnecting…{available&&<a className="try-pocket" href="/pocket.html">Play offline</a>}</>
}

function App(){
  const [searchSlot,setSearchSlot]=useState<HTMLDivElement|null>(null)
  const [tvPending,setTvPending]=useState(false)
  const [prefill,transfer]=useState<{room?:string;tv?:string}>({})
  const [homeVersion,resetHome]=useState(0)
  const [room,setRoom] = useState<Room|null>(null)
  const [reservation,reserve]=useState<Reservation|null>(null)
  const [panel,setPanel] = useState<Panel>((joinCode||joinShortcut)&&!currentSeat()?'join':null)
  const sfx = useSyncExternalStore(sound.onChange,sound.isEnabled)
  const [full,setFull] = useState(false)
  const [offline,setOffline] = useState(false)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState(invalidInvite&&!currentSeat()?'Check the room link. Enter 4 letters or scan the room code.':'')
  const [notice,setNotice] = useState('')
  const [held,setHeld] = useState<Held&{token:string}|null>(null)
  const [back,setBack] = useState<Return&{join:Extract<Action,{type:'join'}>}|null>(null)
  const saving=saver.use()
  const [restoring,setRestoring] = useState(!!currentSeat())
  const last = useRef<Room|null>(null)
  const awaitingSeat=useRef('')
  // The latest view with the night's results, kept for after the room closes.
  const results = useRef<Room|null>(null)
  const [farewell,setFarewell]=useState<Room|null>(null)
  const [closed,setClosed]=useState('')
  const active = useRef(false)
  const host = !room?.watchOnly&&(room?.me==='host'||room?.hosting)
  const seated=room??reservation
  const betweenSightings=room?.game==='spotted'&&room.phase==='play'&&room.me!=='host'
  useWakeLock((!!reservation&&!reservation.resting)||!!room&&!betweenSightings&&(host||room.watchOnly||room.phase==='intro'||room.phase==='play'||room.phase==='reveal'||room.remote===room.me))
  // Prepare the selected board while people join. At the end of a game
  // prepare the next one in the queue, including hands-free transitions.
  const upcoming=room?.phase==='lobby'&&!room.unpicked?room.game:
    room?.phase==='final'?room.queue[0]:undefined
  useEffect(()=>{
    if(upcoming)void loadStage().then(stage=>stage.prepareGame(upcoming)).catch(()=>{})
  },[upcoming])

  // The offer to return ends once this tab has a room of its own.
  useEffect(()=>{if(seated)setHeld(null)},[!!seated])
  // Keep asking until the host answers. The server remembers this connection.
  useEffect(()=>{
    if(!back?.asking)return
    const timer=window.setInterval(()=>action({...back.join,back:true}),2000)
    return ()=>window.clearInterval(timer)
  },[back])

  // Deciding whether to stop shouldn't cost the players time on the clock.
  const onHold=useRef(false)
  function show(next:Panel){
    if(next!=='join')transfer({})
    if((next==='lobby'||next==='exit')&&host&&room?.phase==='play'&&room.canPause&&!room.pausedMs&&room.endAt>0){
      onHold.current=true
      action({type:'pause'})
    }else if(!next&&onHold.current){
      onHold.current=false
      if(room?.pausedMs)action({type:'unpause'})
    }
    setError('')
    if(back)stopAsking()
    setPanel(next)
    if(!next && joinCode) {
      history.replaceState(history.state,'','/')
      joinCode=''
    }
  }
  useEffect(()=>{
    if(!notice) return
    const handle = window.setTimeout(()=>setNotice(''),4200)
    return ()=>window.clearTimeout(handle)
  },[notice])
  function action(data:Action, done?:(ack:Ack)=>void, report?:(reason:string)=>void){
    if(active.current){
      report?.('Wait for the last action to finish, then try again.')
      return
    }
    const entering=data.type==='create'||data.type==='join'||data.type==='resume'
    // The library can paint before the first handshake. Socket.IO buffers a
    // single entry request until connected. Allow for the handshake too, or a
    // slow network gives up just as the connection is ready.
    // Never queue gameplay moves or compete with an existing seat's resume.
    const connecting=!socket.connected
    if(connecting&&(!entering||!socket.active||currentSeat())){
      const notify=report??setNotice
      notify('Connecting to Taptrum. Try again in a moment.')
      return
    }
    if(room?.position && !['leave','end','resume','join','create','letBack','passHost','takeHost','music'].includes(data.type)){
      data={...data,position:room.position}
    }
    if(data.type==='answer' && room?.stage) data={...data,stage:room.stage}
    if(data.type==='start' && room?.game==='draw') data={...data,chooseWord:room.chooseWord!==false}
    if(data.type==='join')data={...data,attempt:joinAttempt(data.code,data.name)}
    if(entering)void loadLobby().catch(()=>{})
    active.current=true
    setBusy(true)
    setError('')
    const sent=markSending()
    setNotice(connecting?'Connecting to Taptrum…':'')
    socket.timeout(connecting?25_000:8000).emit('action',data,(err:Error|null,result:Ack)=>{
      sent()
      setBusy(false)
      active.current=false
      if(connecting)setNotice('')
      if(err){
        const notify=report??setNotice
        notify('Couldn’t reach the room. Please try again.')
        if(socket.connected) socket.disconnect().connect()
        return
      }
      if(data.type==='join'&&!result.away&&!result.asking)finishJoin()
      if(data.type==='join')setBack(result.away||result.asking?{name:data.name,asking:!!result.asking,join:data}:null)
      if(result.asking||result.away)return
      if(!result.ok){
        const reason = result.error??'Couldn’t complete that action.'
        if(data.type==='resume'&&result.retry){
          // The server couldn't settle this yet. Keep the seat and ask again.
          if(currentSeat()){
            setNotice(reason)
            window.setTimeout(()=>{if(currentSeat()&&socket.connected)socket.disconnect().connect()},5000)
          }else setError(reason)
        }
        else if(data.type==='resume'){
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
        else if(report)report(reason)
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
      else if(data.type!=='answer'&&data.type!=='pause'){
        onHold.current=false
        show(null)
      }
      done?.(result)
    })
  }
  function stopAsking(){
    // A new connection withdraws the question from the host's screen.
    if(back?.asking)socket.disconnect().connect()
    setBack(null)
  }
  function offerRejoin(reason:string,code?:string){
    if(!code||reason!=='Your seat is no longer available.'||(joinCode&&joinCode!==code))return false
    // Keep a still-open room within reach after a seat times out.
    // Require a fresh submit, and preserve any different invitation.
    clearRoom('')
    joinCode=code
    history.replaceState(history.state,'','/?join='+joinCode)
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
    awaitingSeat.current=''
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
        awaitingSeat.current=next.code
        rememberPlayer(next)
        reserve(next)
        setRoom(null)
        setRestoring(false)
        return
      }
      receiveRoom(socket,next)
      const arriving=awaitingSeat.current===next.code
      awaitingSeat.current=''
      // Don't leave the how-to sheet over a late player's first timed turn.
      if(arriving)setPanel(current=>current==='help'?null:current)
      reserve(null)
      const prev = last.current
      if(next.hosting&&prev&&!prev.hosting&&prev.me!=='host'){
        const credentials=currentSeat()
        if(credentials){
          forgetPlayer(credentials.token)
          saveSeat({code:credentials.code,token:credentials.token})
        }
        show(null)
        setNotice('You’re hosting room '+next.code+'. This device now runs the game.')
      }
      if((prev?.me==='host'||prev?.hosting)&&!prev.watchOnly&&!next.hosting&&(next.watchOnly||next.me!=='host')){
        clearSongs()
        show(null)
        const name=next.players.find(p=>p.id===next.remote)?.name
        setNotice((name??'Someone else')+' is now hosting.'+(next.watchOnly?'':' You’re still playing, with your score.'))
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
      if(prev?.phase!==next.phase || prev.round!==next.round || prev.gameInstance!==next.gameInstance ||
          prev.tiebreak?.stage!==next.tiebreak?.stage){
        window.scrollTo(0,0)
        if(next.phase==='reveal' && next.me!=='host' && next.game!=='bank'){
          const player=next.players.find(p=>p.id===next.me)
          sound.play(player?.gain?'correct':'reveal')
        }else if(next.phase==='final')playFinal(next)
        else if(next.phase!=='lobby') sound.play(next.phase==='intro'?'ready':next.phase)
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
      if(arriving||prev&&(newStep||prev.phase!==next.phase||prev.round!==next.round))void import('./haptics').then(m=>m.nudgeForTurn(next)).catch(()=>{})
      if(next.phase==='play'&&(next.gameInstance!==prev?.gameInstance||prev?.phase==='intro'))rememberGame(next.game)
      if(next.watchOnly){
        const credentials=currentSeat()
        if(credentials)forgetPlayer(credentials.token)
      }else if(next.me==='host'||next.hosting){
        rememberHost()
        savePlayed(next.history)
        if(next.custom?.progressId&&(next.custom.pending||next.custom.used?.length)&&
          (prev?.phase!==next.phase||prev.round!==next.round||prev.gameInstance!==next.gameInstance||prev.replacement!==next.replacement)){
          void import('./customData').then(({rememberQuizPack})=>{
            const warning=rememberQuizPack(next)
            if(warning)setNotice(warning)
          }).catch(()=>setNotice('Couldn’t save pack progress on this device.'))
        }
      }else{
        rememberPlayer(next)
        rememberQuestion(next)
      }
      last.current=next
      if(results.current?.code!==next.code)results.current=null
      if(next.night?.played)results.current=next
      setFarewell(null)
      setClosed('')
      setRoom(next)
      setRestoring(false)
    }
    socket.on('connect',onConnect).on('disconnect',onDisconnect).on('connect_error',onDisconnect)
      .on('state',onState).on('closed',(reason:string)=>{
        if(offerRejoin(reason,currentSeat()?.code))return
        const night=results.current
        const guest=last.current&&last.current.me!=='host'&&!last.current.hosting
        const wasHost=night?.me==='host'||!!night?.hosting
        results.current=null
        clearRoom(reason)
        // A host has seen the results already, so one game isn't worth a stop.
        const ended=reason==='The host ended the room.'||wasHost&&reason==='You left the room.'
        if(ended&&night&&!night.sharedPhone&&night.night.played>(wasHost?1:0)){
          setNotice('')
          setFarewell(night)
          window.scrollTo(0,0)
        }else if(guest&&sentHome[reason]){
          // Without this, a guest lands among the games with no idea why.
          setNotice('')
          setClosed(reason)
          window.scrollTo(0,0)
        }
      })
    socket.connect()
    document.addEventListener('fullscreenchange',onFull)
    document.addEventListener('pointerdown',sound.unlock)
    const onVisible = ()=>{
      if(document.hidden)return
      if(moved())socket.disconnect()
      if(!socket.connected)socket.connect()
    }
    const onOffline=()=>setOffline(true)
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
  // A closed tab leaves its room open for a while. Offer the way back.
  useEffect(()=>{
    if(currentSeat()||joinCode||import.meta.env.VITE_TRANSPORT==='cloud')return
    let active=true
    void (async()=>{
      for(const {code,token} of recentSeats()){
        const reply:Ack=await socket.timeout(20_000).emitWithAck('action',{type:'held',code,token}).catch(()=>({ok:false,retry:true}))
        if(!active)return
        if(reply.held)return setHeld({...reply.held,token})
        if(!reply.ok&&!reply.retry)forgetPlayer(token)
      }
    })()
    return ()=>{active=false}
  },[])
  // Pick up where a sign-in that left the page began.
  // The recap closes when the next game starts, so nobody misses it.
  const nightOver=panel==='recap'&&!room?.night
  useEffect(()=>{if(nightOver)show(null)},[nightOver])
  useEffect(()=>{
    if(room?.canSaveGroup&&wasSaving(room.code)){
      returnToSaving(null)
      saver.set(true)
    }else if(!room)saver.set(false)
  },[room?.code,room?.canSaveGroup])
  async function hostGame(game:Game,options?:LaunchOptions,unpicked=false,tv?:{code:string;failed:(reason:string)=>void}){
    const group=chosenGroup.get()
    // The account button leaves with the library, so ask for proof first.
    const token=group&&await session.get()?.().catch(()=>null)
    const saved=restore<number|null>('avatar',null)
    const avatar=saved!==null&&Number.isInteger(saved)&&saved>=0&&saved<12?saved:null
    const profile=options?.playHere?{name:restore('name','Host'),avatar:avatar??0,autoAvatar:avatar===null}:{}
    action({type:'create',game,options,unpicked,...profile,history:historyForRoom(),tvCode:tv?.code},()=>{
      if(!group)return
      chosenGroup.set(null)
      void seatCall('open',{group:group.id},token).then(reply=>{
        if(!reply.ok)setNotice('Couldn’t open '+group.name+'. You can add tonight to it from Standings.')
      })
    },tv?.failed)
  }
  const expand = async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {setNotice('Full screen isn’t available in this browser.')}
  }
  const goHome = ()=>{
    if(seated)return show('exit')
    setFarewell(null)
    setClosed('')
    show(null)
    if(!panel){resetHome(v=>v+1);window.scrollTo(0,0)}
  }
  const clearError=()=>{setError('');setBack(null)}
  const askBack=()=>{if(back)action({...back.join,back:true})}
  const exitText = host?'End room':'Leave room'
  const openTv=import.meta.env.VITE_TRANSPORT!=='cloud'&&!seated?(pin:string)=>{
    show(null)
    transfer({tv:pin})
  }:undefined

  if(panel==='join'&&joinCode&&!seated)return <div className="app invite-entry">
    <header className="site-header"><div className="shell topbar">
      <button className="brand" aria-label="Taptrum home" onClick={goHome}><img alt="" src="/taptrum.svg"/>Taptrum</button>
      <button className="icon" onClick={goHome} aria-label="Close"><X/></button>
    </div></header>
    <main className="invite-sheet">
      <Join linked openTv={openTv} checkInvite={checkInvite} back={back} askBack={askBack} giveUp={stopAsking} error={error} clearError={clearError} initialCode={joinCode} busy={busy} onSubmit={action}/>
      {(offline||notice)&&<p className="form-error" role="status">{offline?'Reconnecting…':notice}</p>}
    </main>
  </div>

  const accent=seated&&!room?.unpicked?games[seated.game].color:'#d2ff54'
  if(room?.watchOnly)return <div style={{'--accent':accent} as React.CSSProperties} className="app in-room tv-receiver">
    <DeliveryStatus socket={socket} busy={false} offline={offline} hidden/>
    <div className="tv-toolbar display-mode">
      <span>{offline?'Reconnecting…':'Display only'}</span>
      <button className="icon" aria-label="Leave display" onClick={()=>action({type:'leave'})} disabled={busy}><LogOut/></button>
    </div>
    <Safety socket={socket} step={room.position}><Suspense fallback={<main className="loading">Opening display…</main>}>
      <SharedDisplay room={room} socket={socket}/>
    </Suspense></Safety>
  </div>
  return <div style={{'--accent':accent} as React.CSSProperties} className={'app '+(seated?'in-room theme-'+seated.game:'')} onClickCapture={e=>{
    if((e.target as HTMLElement).closest('button:not(.mute)')) {sound.unlock();sound.play('tap')}
  }}>
    <header className={'site-header'+(!seated&&!restoring?' library-header':'')}><div className="shell topbar">
      <button className="brand" aria-label="Taptrum home" onClick={goHome}><img alt="" src="/taptrum.svg"/>Taptrum</button>
      {!seated&&!restoring&&<div className="search-slot" ref={setSearchSlot}/>}
      <nav aria-label="Game controls">
        {host&&room&&!room.locked&&!room.sharedPhone&&room.phase!=='lobby'&&(!room.hosting||room.phase==='final')&&<Invite room={room} action={action} busy={busy||offline}/>}
        {room&&room.me===room.remote&&(room.phase==='play'||room.phase==='reveal')&&<Suspense fallback={null}>
          <Remote key={room.position} room={room} action={action} busy={busy||offline} back={()=>show('lobby')}/>
        </Suspense>}
        {import.meta.env.VITE_TRANSPORT!=='cloud'&&!restoring&&(!seated||host)&&
          <TvButton socket={socket} room={room} notify={setNotice} onPending={setTvPending} music={on=>action({type:'music',on})}
            incoming={prefill.tv} received={()=>transfer({})} join={code=>{transfer({room:code});show('join')}}
            changing={busy||offline} invite={(enabled,failed)=>action({type:'tvInvite',enabled},undefined,failed)}
            create={(code,failed)=>hostGame('quiz',{family:familyRooms(),playHere:true},true,{code,failed})}/>}
        {host&&room&&!room.sharedPhone&&<Suspense fallback={null}><RoomControls room={room} action={action} busy={busy||offline}/></Suspense>}
        <HeaderTools compact={(!seated&&!restoring)||!!host||!!room?.errands}>
          <button className="head-help" onClick={()=>show('help')} aria-label="How to play" title="How to play"><CircleHelp/><span>How to play</span></button>
          <button className="icon device-button" onClick={()=>show('device')} aria-label="Device settings" title="Device settings" aria-haspopup="dialog"><Accessibility/><span>Device settings</span></button>
          {room?.errands&&<Suspense fallback={null}><ErrandButton compact room={room} action={action} busy={busy||offline}/></Suspense>}
          <button className="icon mute" onClick={()=>sound.toggle()} aria-label={sfx?'Mute sound':'Enable sound'} title={sfx?'Mute sound':'Enable sound'}>{sfx?<Volume2/>:<VolumeX/>}<span>{sfx?'Mute sound':'Enable sound'}</span></button>
          {room?.me==='host'&&!room.tvConnected&&!room.sharedPhone&&<BackgroundMusic room={room}/>}
          {document.fullscreenEnabled&&<button className="icon expand" onClick={expand} aria-label={full?'Exit fullscreen':'Enter fullscreen'} title={full?'Exit fullscreen':'Enter fullscreen'}>{full?<Minimize/>:<Maximize/>}<span>{full?'Exit fullscreen':'Enter fullscreen'}</span></button>}
          {!seated&&<MyPosters/>}
          {Account&&!seated&&!restoring&&<Suspense fallback={null}><Account/></Suspense>}
        </HeaderTools>
        {!seated&&<button className="primary join-button" onClick={()=>show('join')}><ScanLine/>Join room</button>}
        {seated&&<button className="head-exit" onClick={goHome} aria-label={exitText}><LogOut/><span>{exitText}</span></button>}
      </nav>
    </div></header>
    {host&&room&&<Midnight/>}
    {seated&&<DeliveryStatus socket={socket} busy={busy} offline={offline} hidden={!!panel}/>}
    {host&&room?.highlight&&<Suspense fallback={null}>
      <Presenter room={room} action={action} busy={busy||offline} offline={offline}/>
    </Suspense>}
    {room?.hostOffer&&!host&&<TakeOver room={room} busy={busy||offline} action={action}/>}
    {reservation?<Reserved seat={reservation} leave={goHome}/>:!room ? restoring ? <main className="loading" role="status">Opening the room…</main> :
      farewell ? <Suspense fallback={<main className="loading" role="status">Loading…</main>}><Farewell room={farewell} close={goHome}/></Suspense> :
      closed ? <main className="farewell sent-home">
        <span className="farewell-badge"><LogOut/></span>
        <h1 role="status">{sentHome[closed]}</h1>
        <p className="farewell-note">Got another code? You can jump straight in.</p>
        <button className="primary farewell-done" onClick={()=>show('join')}><ScanLine/>Join another room</button>
        <button className="text-button" onClick={goHome}>Browse games</button>
      </main> :
      <Safety socket={socket}><Suspense fallback={<main className="loading" role="status">Loading games…</main>}>
        <Browse key={homeVersion} tvPending={tvPending} searchSlot={searchSlot} busy={busy}
          choose={hostGame} openLobby={options=>hostGame('quiz',options,true)}/>
      </Suspense></Safety> :
      <Safety socket={socket} step={[room.phase,room.gameInstance,room.round,room.stage].join()} returnLobby={host&&room.phase!=='lobby'?()=>show('lobby'):undefined}>
      <Suspense fallback={<main className="loading" role="status">Opening {games[room.game].title}…</main>}>
        {room.phase==='lobby'?<Lobby room={room} action={action} busy={busy||offline} help={()=>show('help')} playHere={()=>show('playHere')}/> :
          <Stage room={room} socket={socket} action={action} busy={busy||offline} returnLobby={()=>show('lobby')}/>}
      </Suspense></Safety>}
    {panel==='recap'&&room?.night&&<Modal className="night recap-night" close={()=>show('exit')} pinned>
      <ModalTitle>Tonight’s recap</ModalTitle>
      <Suspense fallback={<p role="status">Loading…</p>}><Tonight room={room}/></Suspense>
    </Modal>}
    {panel==='device'&&<Modal className="device-settings" close={()=>show(null)} pinned>
      <ModalTitle>Device settings</ModalTitle>
      <Suspense fallback={<p role="status">Loading controls…</p>}><DeviceControls home={!seated}/></Suspense>
    </Modal>}
    {panel&&panel!=='recap'&&panel!=='device'&&(panel!=='otherRoom'||seated)&&<Modal close={()=>show(null)}>
      {panel==='otherRoom'&&seated&&<>
        <ModalTitle>Join room {joinCode}?</ModalTitle>
        <p>You’re {host?'hosting':'in'} room {seated.code} in this tab. Open the invite in a new tab to keep both rooms connected.</p>
        <div className="other-invite">
          <a className="primary" href={'/?join='+joinCode} target="_blank" rel="noopener noreferrer"
            onClick={()=>show(null)}>Open invite<ExternalLink/></a>
          <button className="secondary" onClick={()=>show(null)}>Stay in {seated.code}</button>
        </div>
      </>}
      {panel==='help'&&<Suspense fallback={<ModalTitle>How to play</ModalTitle>}>
        {reservation?<HowTo game={reservation.game} options={reservation.live?.variants}/>:
          room&&!room.unpicked?<HowTo game={room.game} options={room}/>:<><ModalTitle>How to play</ModalTitle><GettingStarted/></>}
      </Suspense>}
      {panel==='join'&&<Join openTv={openTv} checkInvite={checkInvite} back={back} askBack={askBack} giveUp={stopAsking} error={error} clearError={clearError} initialCode={prefill.room??joinCode} busy={busy} onSubmit={action}/>}
      {panel==='playHere'&&room&&<Join hosting error={error} clearError={()=>setError('')} initialCode={room.code} busy={busy} onSubmit={action}/>}
      {seated&&(panel==='lobby'||panel==='exit')&&<>
        <ModalTitle>{panel==='lobby'?'Back to lobby?':exitText+'?'}</ModalTitle>
        <p>{panel==='lobby'?(room?.sharedPhone?'This ends the current game and clears the scores.':'This game’s scores won’t count. Everyone stays in the room and keeps their game night wins.'):
          reservation?'This gives up your spot in the next '+(reservation.nextRound?'round.':'game.'):
          host?room?.group?'This closes the room for all players. Wins are saved with '+room.group.name+'.':room?.night&&room.night.played>0?'This closes the room. Everyone gets to see how the night went.':'This closes the room for all players.':(room&&room.players.some(p=>p.id===room.me&&(p.score>0||room.night?.wins[p.id]>0))?'You’ll give up your seat and your points.':'You’ll give up your seat.')+' To come back, use code '+seated.code+'.'}</p>
        {panel==='exit'&&room&&(room.phase==='lobby'||room.phase==='final')&&room.night.played>1&&
          <button className="text-button exit-recap" onClick={()=>show('recap')}><Trophy/>See tonight’s recap first</button>}
        {panel==='exit'&&room&&(room.hosting||host&&!room.sharedPhone&&!room.practice)&&<PassOn room={room} busy={busy||offline} action={action} held={onHold.current}/>}
        {room?.canWrapUp&&<button className="secondary wrap-up" disabled={busy} onClick={()=>action({type:'wrapUp'},()=>show(null))}><Trophy/>Finish now and show the winner</button>}
        <div className="dialog-actions"><button className="secondary" onClick={()=>show(null)}>Cancel</button><button className={panel!=="lobby"&&host?"primary danger":"primary"} disabled={busy} onClick={()=>action({type:panel==='lobby'?'lobby':host?'end':'leave'})}>{panel==='lobby'?'Back to lobby':exitText}</button></div>
        {panel==='exit'&&room?.canSaveGroup&&room.night?.played>0&&<button className="text-button save-night" onClick={()=>{show(null);saver.set(true)}}>
          <Users/>Save this group and its wins first</button>}
      </>}
      {(offline||notice)&&<p className="form-error" role="status">{offline?'Reconnecting…':notice}</p>}
    </Modal>}
    {held&&!seated&&!restoring&&!panel&&<OpenRoom room={held} busy={busy} dismiss={()=>{forgetPlayer(held.token);setHeld(null)}}
      open={()=>{setHeld(null);action({type:'resume',code:held.code,token:held.token})}}/>}
    {room?.hostAway&&!panel&&<HostAway room={room} action={action} busy={busy||offline}/>}
    {room?.returning&&!panel&&<ComingBack room={room} action={action} busy={busy||offline}/>}
    {saving&&room?.canSaveGroup&&!panel&&<Suspense fallback={null}><SaveGroup room={room}/></Suspense>}
    {!panel && (offline?!seated:notice)&& <Toast key={offline?'offline':notice}>{offline?<OfflineNotice/>:notice}{!offline&&<button className="icon" aria-label="Dismiss" onClick={()=>setNotice('')}><X/></button>}</Toast>}
  </div>
}

surviveTranslation()
helpOlderBrowser()
createRoot(document.getElementById('root')!).render(<Safety><AlbumProvider>
  {television?<Suspense fallback={<main className="loading">Opening TV…</main>}><TvReceiver socket={socket}/></Suspense>:<App/>}
</AlbumProvider></Safety>)
