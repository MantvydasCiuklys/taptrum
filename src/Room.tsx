import './play/phone.css'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { ArrowRight, ArrowLeft, ChartNoAxesColumn, ChevronRight, Clock3, Images, Pause, Play, RotateCcw, TimerReset, Trophy, Users } from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import type { Socket } from 'socket.io-client'
import {NightSummary} from './Night'
import {Tiebreak,TiebreakRecap} from './Tiebreak'
import {TournamentResult} from './GameNight'
import {ArrivalCount} from './Arrivals'
import {AutoNext} from './Pacing'
import {QuizSupply,replayPack} from './QuizSupply'
import {useRememberWords} from './FreshCards'
import {QuestionReview,reviewPending,VoidResult} from './play/QuestionReview'
import { games, isTeam } from './games'
import { Face, finalists, ScoreList, type Props } from './players'
import Signal,{TeamResult} from './play/Signal'
import Circuit from './play/Circuit'
import Spotlight,{MutualPicks} from './play/Spotlight'
import MoodMap from './play/MoodMap'
import LastLift from './play/LastLift'
import WakeRace from './play/WakeRace'
import BankShot from './play/BankShot'
import Beacon,{BeaconResult} from './play/Beacon'
import BaggageCheck,{BagsResult} from './play/BaggageCheck'
import SealedBids from './play/SealedBids'
import Callback from './play/Callback'
import LinkPair from './play/LinkPair'
import SameBrain from './play/SameBrain'
import OddReceipt from './play/OddReceipt'
import HotPotato from './play/HotPotato'
import Alibi from './play/Alibi'
import TheAuction from './play/TheAuction'
import OneWordStory from './play/OneWordStory'
import AfterHours from './play/AfterHours'
import OneEdit from './play/OneEdit'
import MissingMix from './play/MissingMix'
import Market from './play/Market'
import Atlas from './play/Atlas'
import Jobs from './play/Jobs'
import Press from './play/Press'
import Train from './play/Train'
import Table from './play/Table'
import Vault,{VaultTotal} from './play/Vault'
import Shop from './play/Shop'
import Cross,{CrossResult} from './play/Cross'
import Sky,{SkyResult} from './play/Sky'
import Rank,{RankResult} from './play/Rank'
import Bill,{BillResult} from './play/Bill'
import Lens,{LensResult} from './play/Lens'
import Mosaic,{MosaicResult} from './play/Mosaic'
import Spotted,{SpottedResult} from './play/Spotted'
import SamePicture,{PictureResult} from './play/SamePicture'
import Shelf from './play/Shelf'
import Tales from './play/Tales'
import Buzzer from './play/Buzzer'
import Plot,{PlotResult} from './play/Plot'
import Setlist,{SetlistResult} from './play/Setlist'
import {FinishGame} from './play/FinishGame'
import Curio from './play/Curio'
import {JoinCard} from './JoinCard'
import Interval from './play/Interval'
import Recall from './play/Recall'
import Relay from './play/Relay'
import {StoryPrint} from './play/SketchPosters'
import {duration, nextStep, roundLabel, remaining} from './play/round'
import Perform from './play/Perform'
import Flip,{FlipResult} from './play/Flip'
import Sync from './play/Sync'
import Party from './play/Party'
import Choices from './play/Choices'
import Taxi,{TaxiResult} from './play/Taxi'
import Poll from './play/Poll'
import {hasSongs} from './music/localClips'
import PhotoRound from './play/PhotoRound'
import Dub from './play/Dub'
import Intro from './play/Intro'
import Estimate from './play/Estimate'
import Identity from './play/Identity'
import Imposter from './play/Imposter'
import Sketch from './play/Sketch'
import Split from './play/Split'
import Timeline from './play/Timeline'
import type { Room } from './protocol'
import {play} from './sound'

function Countdown({room,busy,action}:Props){
  const [end] = useState(()=>Date.now()+remaining(room))
  const [left,setLeft] = useState(remaining(room))
  useEffect(()=>{
    const timer = window.setInterval(()=>setLeft(Math.max(0,end-Date.now())),100)
    return ()=>window.clearInterval(timer)
  },[end])
  const seconds=Math.ceil(left/1000)
  useEffect(()=>{
    if(room.game!=='interval'&&(room.me==='host'||room.hosting)&&seconds>0&&seconds<4)play('tick')
  },[seconds,room.me,room.hosting,room.game])
  const time=duration(room)+30*room.extensions
  if(room.game==='interval')return <span className="hold-note">{seconds<=4?'Finish now':'One try'}</span>
  const label=seconds<60?seconds+'s':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
  return <div className={'countdown'+(seconds<=5?' hurry':'')}>
    <span><span role="timer"><Clock3/>{label}</span>
      {room.canPause&&room.me==='host'&&<button className="pause-clock" aria-label="Pause game" title="Pause game"
        disabled={busy} onClick={()=>action({type:'pause'})}><Pause/></button>}
    </span>
    <div className="timer-track"><div style={{width:Math.min(100,Math.max(0,left/time/10))+'%'}}/></div>
  </div>
}

function Break({room,busy,action,returnLobby}:Props&{returnLobby:()=>void}){
  const control=room.me==='host'||room.me===room.remote
  const sec=Math.ceil(remaining(room)/1000)
  const missing=room.players.find(player=>player.id===room.missingPlayer)
  return <section className="take-break" aria-live="polite">
    <span><Pause/></span>
    <h1>{missing?'Waiting for '+missing.name:'Game paused'}</h1>
    {missing&&<p>The clock will restart when their phone reconnects.</p>}
    <p>{sec===1?'1 second':sec+' seconds'} left in this {room.stage?'stage':'round'}.</p>
    {control?<><button className="primary" disabled={busy} onClick={()=>action({type:'unpause'})}><Play/>{missing?'Resume anyway':'Resume game'}</button>
      <button className="text-button" onClick={returnLobby}><ArrowLeft/>Back to lobby</button></>:
      !missing&&<p className="phone-hint">The host will resume the game.</p>}
  </section>
}

type GameProps=Props&{socket:Socket}
export default function Stage(props:GameProps&{returnLobby:()=>void}){
  // On a cold phone this module may mount seconds after the state arrived.
  // Use one corrected snapshot for the timer and all game-specific cues.
  const room=useMemo(()=>{
    const r=props.room
    return r.receivedAt===undefined?r:{...r,serverNow:r.serverNow+Math.max(0,Date.now()-r.receivedAt)}
  },[props.room])
  return room.phase==='final'?<Results {...props} room={room}/>:<Match {...props} room={room}/>
}
const SoundBooth=lazy(()=>import('./play/SoundBooth'))
export function Round(props:Props & {socket?:Socket;onPracticeDraw?:(picture:NonNullable<Room['picture']>)=>void}){
  switch(props.room.game){
    case 'taxi':return <Taxi {...props}/>
    case 'poll':return <Poll {...props}/>
    case 'soundbooth':return <Suspense fallback={<p role="status">Opening the booth…</p>}><SoundBooth {...props}/></Suspense>
    case 'photo':return <PhotoRound {...props}/>
    case 'dub':return <Dub {...props}/>
    case 'mood':return <MoodMap {...props}/>
    case 'lift':return <LastLift {...props}/>
    case 'wake':return <WakeRace {...props}/>
    case 'bank':return <BankShot {...props}/>
    case 'beacon':return <Beacon {...props}/>
    case 'bags':return <BaggageCheck {...props}/>
    case 'bid':return <SealedBids {...props}/>
    case 'callback':return <Callback {...props}/>
    case 'link':return <LinkPair {...props}/>
    case 'brain':return <SameBrain {...props}/>
    case 'receipt':return <OddReceipt {...props}/>
    case 'potato':return <HotPotato {...props}/>
    case 'alibi':return <Alibi {...props}/>
    case 'auction':return <TheAuction {...props}/>
    case 'story':return <OneWordStory {...props}/>
    case 'intro':return <Intro {...props}/>
    case 'shop':return <Shop {...props}/>
    case 'cross':return <Cross {...props}/>
    case 'sky':return <Sky {...props}/>
    case 'rank':return <Rank {...props}/>
    case 'bill':return <Bill {...props}/>
    case 'lens':return <Lens {...props}/>
    case 'mosaic':return <Mosaic {...props}/>
    case 'spotted':return <Spotted {...props}/>
    case 'tales':return <Tales {...props}/>
    case 'picture':return <SamePicture {...props}/>
    case 'shelf':return <Shelf {...props}/>
    case 'buzzer':return <Buzzer {...props}/>
    case 'plot':return <Plot {...props}/>
    case 'setlist':return <Setlist {...props}/>
    case 'museum':return <Curio {...props}/>
    case 'vault':return <Vault {...props}/>
    case 'parcel':return <AfterHours {...props}/>
    case 'atlas':return <Atlas {...props}/>
    case 'jobs':return <Jobs {...props}/>
    case 'press':return <Press {...props}/>
    case 'train':return <Train {...props}/>
    case 'table':return <Table {...props}/>
    case 'spotlight':return <Spotlight {...props}/>
    case 'circuit':return <Circuit {...props}/>
    case 'edit':return <OneEdit {...props}/>
    case 'mix':return <MissingMix {...props}/>
    case 'market':return <Market {...props}/>
    case 'interval':return <Interval {...props}/>
    case 'signal':return <Signal {...props}/>
    case 'recall':return <Recall {...props}/>
    case 'relay':return <Relay {...props}/>
    case 'flip':return <Flip {...props}/>
    case 'mime':
    case 'describe':return <Perform {...props}/>
    case 'sync':return <Sync {...props}/>
    case 'dilemma':return <Split {...props}/>
    case 'readroom':
    case 'punchline':
    case 'whosaid':return <Party {...props}/>
    case 'draw':return <Sketch {...props}/>
    case 'imposter':return <Imposter {...props}/>
    case 'identity':return <Identity {...props}/>
    case 'estimate':return <Estimate {...props}/>
    case 'timeline':return <Timeline {...props}/>
    default:return <Choices {...props}/>
  }
}

function PhoneScore({room}:{room:Room}){
  const [open,setOpen]=useState(false)
  const me=room.players.find(p=>p.id===room.me)!
  const standings=room.phase==='reveal'&&room.players.length>1
  return <>
    <div className="my-score">
      <Face player={me} small/>
      {room.phase==='reveal'&&me.gain>0&&<strong className="earned">+{me.gain}</strong>}
      <strong>{me.score.toLocaleString()} pts</strong>
      {standings&&<button className="view-scores" onClick={()=>setOpen(true)} aria-label="View scores">
        <ChartNoAxesColumn/><span>Scores</span><ChevronRight/>
      </button>}
    </div>
    {standings&&open&&<Modal className="phone-standings" close={()=>setOpen(false)}>
      <ModalTitle>Scores</ModalTitle>
      <p>{games[room.game].title} · {roundLabel(room)}</p>
      <ScoreList room={room}/>
      <button className="secondary" onClick={()=>setOpen(false)}>Back to round</button>
    </Modal>}
  </>
}

export function Match(props:GameProps & {returnLobby:()=>void}){
  const {room,busy,action,returnLobby}=props
  useRememberWords(room)
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const me=room.players.find(p=>p.id===room.me)
  // A sleeping inspector's cart is temporarily removed from the belt.
  const eligible=room.players.filter(p=>p.eligible!==false && (p.connected||(p.answered&&room.game!=='bags')))
  const answered=eligible.filter(p=>p.answered).length
  const step=nextStep(room)
  const gallery=room.game==='relay'
  const scored=!gallery&&room.game!=='cross'&&room.game!=='bill'&&!room.flip?.teams&&!isTeam(room.game)
  const untimed=!games[room.game].seconds
  const gettingReady=room.flip&&room.flip.step!=='live'
  return <main className={'room match '+(host?'host':'player')}>
    <div className="round-bar">
      <span>{games[room.game].title}</span>
      <span>{roundLabel(room)}</span>
      {reveal?<strong>{gallery?'Gallery':'Results'}</strong>:gettingReady?<strong>Get ready</strong>:untimed?<strong>Untimed</strong>:room.pausedMs?<strong>Paused</strong>:<Countdown key={room.endAt} {...props}/>}
    </div>
    {!!room.pausedMs&&<Break {...props}/>}
    {reveal&&<AutoNext {...props}/>}
    <div className="gameplay" hidden={!!room.pausedMs} inert={!!room.pausedMs}>
      {room.questionReview?.state==='void'?<VoidResult room={room}/>:
        <Round key={room.gameInstance+'-'+room.round+'-'+room.stage+(room.replacement?'-replacement':'')} {...props}/>}
      {reveal&&room.questionReview&&<QuestionReview key={room.position} {...props}/>}
      {untimed&&room.game!=='buzzer'&&host&&!reveal&&<JoinCard room={room} live/>}
    </div>
    {room.crewShortage&&<p className="crew-shortage" role="status">
      {room.crewShortage==='offline'
        ?room.game==='picture'?'Waiting for a guide and at least one builder to reconnect.':'Waiting for players to reconnect. '+games[room.game].min+' players are needed to continue.'
        :'Too few players remain for another round. You can still see the results.'}
    </p>}
    {room.pausedMs?null:host?<div className="host-action">
      <button className="text-button" onClick={returnLobby}><ArrowLeft/>Back to lobby</button>
      {step.status&&<span><Users/>{answered} / {eligible.length} {step.status}</span>}
      <div className="action-buttons">
        {!reveal&&!untimed&&!gettingReady&&!room.flip?.stealing&&room.extensions<4&&<button className="extend secondary" disabled={busy}
          aria-label="Add 30 seconds" title="Add 30 seconds" onClick={()=>action({type:'extend'})}><TimerReset/>+30s</button>}
        {untimed&&!reveal?<FinishGame room={room} action={action} busy={busy}/>:(!gettingReady||reveal||!room.sharedPhone)&&<button className={step.action==='reveal'||gallery&&reveal?'secondary':'primary'} disabled={busy||reviewPending(room)} onClick={()=>action({type:step.action})}>
          {step.label}<ArrowRight/>
        </button>}
      </div>
    </div>:<>
      {!reveal&&room.phoneMode&&step.status&&eligible.length>1&&<div className="phone-count" role="status"><Users/>{answered} / {eligible.length} {step.status}</div>}
      {me&&scored&&<PhoneScore room={room} key={room.round}/>}
      {!reveal&&room.me===room.remote&&room.stage==='clues'&&<button className="primary remote-next" disabled={busy} onClick={()=>action({type:'vote'})}>{step.label}<ArrowRight/></button>}
    </>}
    {reveal&&host&&scored&&<ScoreList room={room}/>}
    {reveal&&!host&&(room.remote===room.me?<button className="primary remote-next" disabled={busy||reviewPending(room)} onClick={()=>action({type:'next'})}>{step.label}<ArrowRight/></button>:!(room.flip?.next&&room.endAt)&&<p className="phone-hint">Waiting for the host…</p>)}
  </main>
}

function Outcome({room,winners}:{room:Room;winners:Room['players']}){
  if(room.flip?.teams)return <FlipResult room={room}/>
  switch(room.game){
    case 'taxi':return <TaxiResult room={room}/>
    case 'plot':return <PlotResult room={room}/>
    case 'setlist':return <SetlistResult room={room}/>
    case 'spotted':return <SpottedResult room={room}/>
    case 'cross':return <CrossResult room={room}/>
    case 'picture':return <PictureResult room={room}/>
    case 'sky':return <SkyResult room={room}/>
    case 'beacon':return <BeaconResult room={room}/>
    case 'bags':return <BagsResult room={room}/>
    case 'rank':return <RankResult room={room}/>
    case 'bill':return <BillResult room={room}/>
    case 'lens':return <LensResult room={room}/>
    case 'mosaic':return <MosaicResult room={room}/>
    case 'vault':return <VaultTotal room={room}/>
    case 'relay':return <>
      <Images className="trophy"/><h1>That’s a wrap!</h1>
      <p>{room.chainCount??room.players.length} stories · {room.total} rounds</p>
    </>
  }
  if(isTeam(room.game))return <TeamResult room={room}/>
  const title=!winners.length?'No points this time':winners.length>1?'It’s a tie!':
    winners[0].id===room.me?'You win!':winners[0].name+' wins!'
  return <>
    <Trophy className="trophy"/><h1>{title}</h1>
    <p>{games[room.game].title} · Final scores</p>
    <ScoreList room={room} final/>
  </>
}

export function Results({room,action,busy}:Props){
  const [widen,allowWider]=useState(false)
  if(room.tiebreak&&room.tiebreak.stage!=='done')return <Tiebreak key={room.tiebreak.attempt} room={room} busy={busy} action={action}/>
  const gallery=room.game==='relay'
  const finished=finalists(room)
  const high=Math.max(0,...finished.map(p=>p.score))
  const winners=finished.filter(p=>room.tiebreak?room.tiebreak.leaders.includes(p.id):high>0&&p.score===high)
  const host=room.me==='host'
  const away=room.players.filter(p=>!p.left&&!p.connected)
  const needsSongs=!!room.playlist&&(host||room.hosting)&&!room.display&&!hasSongs(room)
  const review=!!room.waitingCount||away.length>0||needsSongs
  const ready=room.players.filter(p=>p.connected).length>=games[room.game].min
  return <main className="room results">
    {(winners.length>0||gallery||isTeam(room.game))&&<div className="confetti" aria-hidden="true">{Array.from({length:42},(_,i)=><i key={i} style={{left:(i*17.53%100)+'%',animationDelay:(i%11)*.13+'s'}}/>)}</div>}
    <Outcome room={room} winners={winners}/>
    <AutoNext room={room} busy={busy} action={action}/>
    <TiebreakRecap room={room}/>
    <TournamentResult room={room}/>
    {gallery&&<StoryPrint room={room} action={action} busy={busy}/>}
    {room.mutual?.length?<MutualPicks room={room}/>:null}
    <NightSummary room={room} busy={busy} action={action}/>
    <ArrivalCount room={room}/>
    {away.length>0&&(host||room.me===room.remote)&&<p role="status">{away.length===1?away[0].name+' is reconnecting. Their seat is saved.':away.length+' players are reconnecting. Their seats are saved.'}</p>}
    {!review&&(host||room.me===room.remote)&&<QuizSupply room={room} widen={widen} change={allowWider}/>}
    {(host||room.me===room.remote)?<div className="result-actions">
      {review?<button className="primary" disabled={busy} onClick={()=>action({type:'lobby'})}><Users/>{needsSongs?'Review playlist':'Review players'}</button>:<>
        <button className="secondary" disabled={busy} onClick={()=>action({type:'lobby'})}><ArrowLeft/>Back to lobby</button>
        <button className={room.queue.length?"secondary":"primary"} disabled={!ready||busy} onClick={()=>action({type:'start',widen:widen||undefined,restartPack:replayPack(room)})}><RotateCcw/>{replayPack(room)?'Replay pack':'Play again'}</button>
      </>}
    </div>:<p>Waiting for the host…</p>}
  </main>
}
