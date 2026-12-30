import {Round,useGameView,prepareGame} from './play/views'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ArrowRight, ArrowLeft, Check, ChartNoAxesColumn, ChevronRight, Clock3, Hourglass, Images, Pause, PenLine, Play, FastForward, RotateCcw, TimerReset, Trophy, Users, WifiOff } from 'lucide-react'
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
import { countsDouble, games, isTeam } from './games'
import {GroupPrompt} from './GroupPrompt'
import {Briefing} from './Briefing'
import {useFit} from './useFit'
import {Glide} from './Glide'
import {TeamMark} from './TeamMark'
import {TeamBoard,teamResult,teamPlace} from './Teams'
import {Announcer} from './Announcer'
import {CheerBar,CheerStage} from './Cheers'
import { Face, ScoreList, type Props } from './players'
import Avatar from './Avatar'
import {finale,hidesStandings,placeOf,podium,pairResult,standing} from './finale'
import {SoloFinish} from './SoloFinish'
import {useHostKeys} from './useHostKeys'
import {isWaitingOnMe,nudge} from './haptics'
import {FinishGame} from './play/FinishGame'
import {JoinCard} from './JoinCard'
import {duration, nextStep, roleResult, roundLabel, remaining} from './play/round'
import {hasSongs} from './music/localClips'
import type { Room } from './protocol'
import {play} from './sound'
export {prepareGame} from './play/views'
// Last, so its compact boards can override each game's own layout.
import './tv-stage.css'

function Countdown({room,busy,action}:Props){
  const [start] = useState(()=>({left:remaining(room),end:Date.now()+remaining(room)}))
  const [seconds,setSeconds] = useState(Math.ceil(start.left/1000))
  // Render once a second. The bar drains by itself, so phones can rest in between.
  useEffect(()=>{
    let timer=0
    const update=()=>{
      const left=Math.max(0,start.end-Date.now())
      setSeconds(Math.ceil(left/1000))
      if(left)timer=window.setTimeout(update,left%1000+10)
    }
    update()
    return ()=>window.clearTimeout(timer)
  },[start])
  useEffect(()=>{
    if(room.game!=='interval'&&(room.me==='host'||room.hosting)&&seconds>0&&seconds<4)play('tick')
  },[seconds,room.me,room.hosting,room.game])
  const mine=room.me!=='host'&&isWaitingOnMe(room)
  useEffect(()=>{
    if(mine&&seconds===5&&room.game!=='interval')nudge([30,60,30])
  },[mine,seconds,room.game])
  const time=duration(room)+30*room.extensions
  const gone=(left:number)=>'translateX('+(Math.min(100,Math.max(0,left/time/10))-100)+'%)'
  if(room.game==='interval')return <span className="hold-note">{seconds<=4?'Finish now':'One try'}</span>
  const label=seconds<60?seconds+'s':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
  return <div className={'countdown'+(seconds<=5?' hurry':'')}>
    <span><span role="timer"><Clock3/>{label}</span>
      {room.canPause&&room.me==='host'&&<button className="pause-clock" aria-label="Pause game" title="Pause game (P)"
        disabled={busy} onClick={()=>action({type:'pause'})}><Pause/></button>}
    </span>
    <div className="timer-track"><div style={{transform:gone(seconds*1000),animationDuration:start.left+'ms','--from':gone(start.left)} as CSSProperties}/></div>
  </div>
}

function Break({room,busy,action,returnLobby}:Props&{returnLobby:()=>void}){
  const control=room.me==='host'||room.me===room.remote
  const sec=Math.ceil(remaining(room)/1000)
  const missing=room.players.find(player=>player.id===room.missingPlayer)
  const potato=missing&&room.game==='potato'
  const receiver=potato?room.players.find(p=>p.id===room.potato?.next):undefined
  const resume=potato?receiver?'Pass to '+receiver.name:'End round':missing?'Resume anyway':'Resume game'
  const scored=!room.teams&&!isTeam(room.game)&&room.players.length>1&&room.players.some(p=>p.score>0)
  return <section className="take-break" aria-live="polite">
    <span><Pause/></span>
    <h1>{missing?'Waiting for '+missing.name:'Game paused'}</h1>
    {missing&&<p>The clock will restart when their phone reconnects.</p>}
    <p>{sec===1?'1 second':sec<60?sec+' seconds':Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')} left in this {room.stage?'stage':'round'}.</p>
    {control?<><button className="primary" disabled={busy} onClick={()=>action({type:'unpause'})}><Play/>{resume}</button>
      <button className="text-button" onClick={returnLobby}><ArrowLeft/>Back to lobby</button></>:
      !missing&&<p className="phone-hint">{room.hostOffline?'Host reconnecting…':(room.players.find(p=>p.id===room.remote)?.name??'The host')+' will resume the game.'}</p>}
    {scored&&<div className="break-scores"><h2>Scores so far</h2><ScoreList room={room}/></div>}
    {(room.me==='host'||room.hosting)&&!room.locked&&!room.sharedPhone&&!room.practice&&room.players.length<12&&
      <p className="break-invite">Someone just arrived? Room code <b>{room.code}</b></p>}
  </section>
}

// Seconds until the results move on by themselves, or nothing to count.
function useAutoNext(room:Room){
  const counting=room.phase==='reveal'&&!room.flow&&!room.flip&&room.endAt>0
  const [left,setLeft]=useState(0)
  useEffect(()=>{
    if(!counting)return
    const end=Date.now()+remaining(room)
    const update=()=>setLeft(Math.max(1,Math.ceil((end-Date.now())/1000)))
    update()
    const timer=window.setInterval(update,250)
    return ()=>window.clearInterval(timer)
  },[counting,room.endAt])
  return counting?left:0
}

// The big screen plays a soft note for every answer, climbing a scale as the
// room fills up. Keep it out of games where people are listening or counting.
const silent=new Set(['intro','mix','setlist','interval','soundbooth'])
const scale=[1,9/8,5/4,3/2,5/3,2]
function useAnswerNotes(room:Room,answered:number,total:number){
  const heard=useRef(answered)
  useEffect(()=>{
    const more=answered>heard.current
    heard.current=answered
    if(!more||room.me!=='host'||room.phase!=='play'||room.pausedMs||silent.has(room.game)||!nextStep(room).status)return
    play('lock',scale[Math.min(scale.length-1,Math.floor(answered/total*(scale.length-1)))])
  },[answered])
}

type GameProps=Props&{socket:Socket;sideScores?:boolean}
type StageProps=GameProps&{returnLobby:()=>void}
export default function Stage(props:StageProps){
  const {room}=props
  useHostKeys(room,props.busy||reviewPending(room),props.action)
  useEffect(()=>{
    if(room.phase==='intro')void prepareGame(room.game)
  },[room.game,room.phase])
  return <>
    {room.me!=='host'&&<Announcer room={room}/>}
    {room.phase==='intro'?<Briefing {...props}/>:<GameStage {...props}/>}
  </>
}

function GameStage(props:StageProps){
  useGameView(props.room.game)
  // On a cold phone this module may mount seconds after the state arrived.
  // Use one corrected snapshot for the timer and all game-specific cues.
  const room=useMemo(()=>{
    const r=props.room
    return r.receivedAt===undefined?r:{...r,serverNow:r.serverNow+Math.max(0,Date.now()-r.receivedAt)}
  },[props.room])
  return <>
    {room.phase==='final'?<Results {...props} room={room}/>:<Match {...props} room={room}/>}
    <CheerBar room={room} socket={props.socket}/>
    <CheerStage room={room} socket={props.socket}/>
  </>
}
// Everyone answers once here, so silence means the clock ran out.
const oneAnswer=new Set(['atlas','timeline','estimate','poll','bid','sync'])

function PhoneScore({room}:{room:Room}){
  const [open,setOpen]=useState(false)
  const me=room.players.find(p=>p.id===room.me)!
  const reveal=room.phase==='reveal'
  // Games with one right answer can say plainly whether you had it.
  const verdict=room.questionReview?.state==='void'?'Voided':
    room.game==='quiz'&&room.correct!=null?room.answer===undefined?'No answer':room.answer===room.correct?'Correct':'Not this time':
    reveal&&oneAnswer.has(room.game)&&room.answer===undefined?'No answer in time':undefined
  const standings=reveal&&room.players.length>1&&!hidesStandings(room)
  // In teams, the side decides the game, not your own place.
  const place=room.teams?reveal?teamPlace(room):undefined:placeOf(room,room.me)
  return <>
    {reveal?<section className={'my-score my-result'+(me.gain>0?' gained':'')} aria-label="Your result">
      <span className="my-gain">
        {verdict&&<small>{verdict}</small>}
        <strong>{me.gain>0?'+'+me.gain.toLocaleString():roleResult(room)??'No points'}</strong>
      </span>
      <span className="my-total">
        <b>{me.score.toLocaleString()} pts</b>
        {standings&&<button className="view-scores" onClick={()=>setOpen(true)} aria-label={(place?(room.teams?'Your team: ':'')+place+'. ':'')+'View scores'}>
          {room.teams&&me.team!==undefined?<TeamMark team={me.team} silent/>:<ChartNoAxesColumn/>}<span>{place??'Scores'}</span><ChevronRight/>
        </button>}
      </span>
    </section>:<div className="my-score">
      <Face player={me} small/>
      {place&&<span className="my-place">{place}</span>}
      <strong>{me.score.toLocaleString()} pts</strong>
    </div>}
    {standings&&open&&<Modal className="phone-standings" close={()=>setOpen(false)}>
      <ModalTitle>Scores</ModalTitle>
      <p>{games[room.game].title} · {roundLabel(room)}</p>
      <TeamBoard room={room}/>
      <ScoreList room={room}/>
      <button className="secondary" onClick={()=>setOpen(false)}>Back to round</button>
    </Modal>}
  </>
}

// Icons light up as answers come in.
function AnswerFaces({players}:{players:Room['players']}){
  return <span className="answer-faces" aria-hidden="true">{players.map(p=>
    <span key={p.id} className={p.answered?'done':undefined}><Avatar index={p.avatar} size={30}/>{p.answered&&<Check/>}</span>)}</span>
}

export const hasRoundScores=(room:Room)=>!['relay','cross','bill'].includes(room.game)&&!room.flip?.teams&&!isTeam(room.game)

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
  // Say who dropped out, or the count just shrinks and nobody knows why.
  const gone=reveal||!step.status?[]:room.players.filter(p=>!p.left&&!p.connected&&!p.answered)
  const actor=reveal?undefined:room.players.find(p=>p.id===(room.drawer??room.performer))
  const stuck=actor&&!actor.left&&!actor.connected&&room.game!=='flip'?actor:undefined
  useAnswerNotes(room,answered,eligible.length)
  // Once most people are done, name the last one or two so friends can give
  // them a push. Nobody owes an answer in a race to solve something.
  const missing=eligible.filter(p=>!p.answered)
  const holdouts=!reveal&&!room.pausedMs&&eligible.length>2&&missing.length<=Math.min(2,answered)&&step.status!=='solved'?
    missing.map(p=>p.name):[]
  // Once your own answer is in, see who everyone is waiting for.
  // Moving on now would cut someone off, so don't make it the obvious choice.
  const early=step.action==='vote'&&!!step.status&&answered<eligible.length&&['write','raise','rank','guess','inspect'].includes(room.stage??'')
  const waiting=!reveal&&!!step.status&&eligible.length>1&&answered<eligible.length&&!!me?.answered&&me.eligible!==false
  const gallery=room.game==='relay'
  const scored=hasRoundScores(room)
  const untimed=!games[room.game].seconds
  const gettingReady=room.flip&&room.flip.step!=='live'
  const left=useAutoNext(room)
  const board=useFit(host&&!room.display&&!room.pausedMs,[room.gameInstance,room.phase,room.round,room.stage].join())
  const upNext=me&&room.nextUp===me.id&&<p className="turn-next"><Hourglass/><span><b>You’re up next</b> {reveal?'Get ready.':'After this turn.'}</span></p>
  return <div className="match-frame"><main ref={board} className={'room match '+(host?'host':'player')}>
    <Glide board={board} phase={room.phase} round={[room.gameInstance,room.round,room.stage].join()}/>
    <div className="round-bar" data-your-turn={!host&&isWaitingOnMe(room)||undefined}>
      <span>{games[room.game].title}</span>
      <span className={countsDouble(room.game,room.round,room.total)?'double-round':undefined}>{roundLabel(room)}</span>
      {reveal?<strong>{gallery?'Gallery':'Results'}</strong>:gettingReady?<strong>Get ready</strong>:untimed?<strong>Untimed</strong>:room.pausedMs?<strong>Paused</strong>:<Countdown key={room.endAt} {...props}/>}
    </div>
    {/* Results can run past a phone's screen, so what you earned comes first. */}
    {reveal&&!host&&me&&scored&&<PhoneScore room={room} key={room.round}/>}
    {reveal&&upNext}
    {!!room.pausedMs&&<Break {...props}/>}
    {reveal&&<AutoNext {...props}/>}
    {room.fromFriend&&!room.pausedMs&&<p className="from-friend"><PenLine/>Written by someone in this room</p>}
    <div className="gameplay" hidden={!!room.pausedMs} inert={!!room.pausedMs}>
      {room.questionReview?.state==='void'?<VoidResult room={room}/>:
        <Round key={room.gameInstance+'-'+room.round+'-'+(['tales','brain','story','echo'].includes(room.game)?room.me:room.stage)+(room.replacement?'-replacement':'')} {...props}/>}
      {reveal&&room.questionReview&&<QuestionReview key={room.position} {...props}/>}
      {untimed&&room.game!=='buzzer'&&host&&!reveal&&<JoinCard room={room} live/>}
    </div>
    {stuck&&!room.pausedMs&&!room.crewShortage&&<p className="crew-shortage" role="status">{stuck.name}’s phone lost connection. {host||room.hosting?'Wait a moment, or move on to skip this turn.':'Their turn goes on when they’re back.'}</p>}
    {room.crewShortage&&<p className="crew-shortage" role="status">
      {room.crewShortage==='offline'
        ?room.game==='picture'?'Waiting for a guide and at least one builder to reconnect.':'Waiting for players to reconnect. '+games[room.game].min+' players are needed to continue.'
        :'Too few players remain for another round. You can still see the results.'}
    </p>}
    {room.pausedMs?null:host?<div className="host-action">
      <button className="text-button" aria-label="Back to lobby" onClick={returnLobby}>
        <ArrowLeft/><span>Back to lobby</span><span className="lobby-short">Lobby</span>
      </button>
      {step.status&&<span className="answer-status"><AnswerFaces players={eligible}/>
        <span>{answered} / {eligible.length} {step.status}</span>{holdouts.length>0&&<em>Waiting for {holdouts.join(' and ')}</em>}
        {!stuck&&gone.length>0&&<em className="gone"><WifiOff/>{gone.length>2?gone.length+' phones':gone.map(p=>p.name).join(' and ')} reconnecting</em>}</span>}
      <div className="action-buttons">
        {!reveal&&!untimed&&!gettingReady&&!room.flip?.stealing&&room.extensions<4&&<button className="extend secondary" disabled={busy}
          aria-label="Add 30 seconds" title="Add 30 seconds" onClick={()=>action({type:'extend'})}><TimerReset/>+30s</button>}
        {reveal&&!gallery&&!room.flip&&!room.autoSeconds&&<>
          {left>0&&<button className="extend secondary" disabled={busy||reviewPending(room)} aria-label="Hold these results" title="Hold these results"
            onClick={()=>action({type:'hold'})}><Pause/></button>}
          <button className="extend secondary auto-rounds" disabled={busy||reviewPending(room)} aria-pressed={!!room.autoNext} title="Start each round automatically"
            onClick={()=>action({type:'autoNext',on:!room.autoNext})}><FastForward/>Auto</button>
        </>}
        {untimed&&!reveal?<FinishGame room={room} action={action} busy={busy}/>:(!gettingReady||reveal||!room.sharedPhone)&&<button className={step.action==='reveal'||gallery&&reveal||early?'secondary':'primary'} disabled={busy||reviewPending(room)}
          title={reveal&&!gallery?'Space or → also works':undefined} onClick={()=>action({type:step.action,...(early?{soon:true}:{})})}>
          {step.label}{left>0&&<span className="next-in">{left}s</span>}<ArrowRight/>
        </button>}
      </div>
    </div>:<>
      {waiting?<div className="phone-wait" role="status">
        <AnswerFaces players={eligible}/>
        <span>{answered} / {eligible.length} {step.status}</span>
        {holdouts.length>0&&<em>Waiting for {holdouts.join(' and ')}</em>}
      </div>:!reveal&&room.phoneMode&&step.status&&eligible.length>1&&<div className="phone-count" role="status"><Users/>{answered} / {eligible.length} {step.status}</div>}
      {!reveal&&upNext}
      {!reveal&&me&&scored&&<PhoneScore room={room} key={room.round}/>}
      {!reveal&&room.me===room.remote&&room.stage==='clues'&&<button className="primary remote-next" disabled={busy} onClick={()=>action({type:'vote'})}>{step.label}<ArrowRight/></button>}
    </>}
    {reveal&&host&&scored&&!hidesStandings(room)&&<TeamBoard room={room}/>}
    {reveal&&host&&scored&&room.game!=='identity'&&!props.sideScores&&<ScoreList room={room}/>}
    {reveal&&!host&&(room.remote===room.me?<button className="primary remote-next" disabled={busy||reviewPending(room)} onClick={()=>action({type:'next'})}>{step.label}{left>0&&<span className="next-in">{left}s</span>}<ArrowRight/></button>:!room.flow&&!(room.flip?.next&&room.endAt)&&<p className="phone-hint">{left>0?(room.round<room.total?step.label+' in ':'Final scores in ')+left+'s':room.hostOffline?'Host reconnecting…':'Waiting for the host…'}</p>)}
  </main></div>
}

function TeamResult({room}:Pick<Props,'room'>){
  const market=room.game==='market'
  const team=room.team!
  const pct=team.total?Math.round(team.hits/team.total*100):0
  const train=room.game==='train'
  const shelf=room.game==='shelf'
  const title=shelf?(pct===100?'Perfect recall!':pct+'% remembered'):
    train?(pct===100?'Every case solved!':team.hits+' of '+team.total+' cases solved'):
    market?(team.perfect===room.total?'Every map solved!':team.perfect+' of '+room.total+' maps solved'):
    pct===100?'Perfect connection!':pct+'% of signals delivered'
  return <>
    <Users className="trophy"/>
    <h1>{title}</h1>
    <p>{games[room.game].title} · Team result</p>
    <div className="team-totals">
      <div><strong>{team.hits} / {team.total}</strong><span>{shelf?'Correct answers':train?'Cases solved':market?'Correct pins':'Signals delivered'}</span></div>
      <div><strong>{team.perfect} / {room.total}</strong><span>Perfect rounds</span></div>
    </div>
  </>
}

function Outcome({room,winners}:{room:Room;winners:Room['players']}){
  const {Result}=useGameView(room.game)
  if(Result&&(room.game!=='flip'||room.flip?.teams))return <Result room={room}/>
  if(room.game==='relay')return <>
    <Images className="trophy"/><h1>That’s a wrap!</h1>
    <p>{room.chainCount??room.players.length} stories · {room.total} rounds</p>
  </>
  if(isTeam(room.game))return <TeamResult room={room}/>
  if(room.players.length===1&&games[room.game].min===1&&room.game!=='buzzer')
    return <SoloFinish room={room} key={room.gameInstance}/>
  const pair=pairResult(room)
  const title=room.teams?teamResult(room):pair?pair:!winners.length?'No points this time':winners.length===2?winners.map(p=>p.id===room.me?'You':p.name).sort((a,b)=>Number(b==='You')-Number(a==='You')).join(' & ')+' win!':winners.length>1?'It’s a tie!':
    winners[0].id===room.me?'You win!':winners[0].name+' wins!'
  // On your own phone your own finish comes first.
  const me=room.players.find(p=>p.id===room.me)
  const place=!room.teams&&!pair&&winners.length&&me&&!winners.includes(me)?placeOf(room,me.id):undefined
  if(me&&place)return <>
    <span className="my-finish"><Avatar index={me.avatar} size={64}/></span>
    <h1>{place}</h1>
    <p>{winners.length>1?'First place is a tie':winners[0].name+' wins '+games[room.game].title}</p>
    <ScoreList room={room} final/>
  </>
  return <>
    {!(room.me==='host'&&podium(room))&&<Trophy className="trophy"/>}<h1>{title}</h1>
    <p>{games[room.game].title} · {room.teams?'Average points per player':'Final scores'}</p>
    <TeamBoard room={room} final/>
    <ScoreList room={room} final/>
  </>
}

export function Results({room,action,busy}:Props){
  if(room.tiebreak&&room.tiebreak.stage!=='done')return <Tiebreak key={room.tiebreak.attempt} room={room} busy={busy} action={action}/>
  return <FinalStandings room={room} action={action} busy={busy}/>
}

function FinalStandings({room,action,busy}:Props){
  const {Extra}=useGameView(room.game)
  const [widen,allowWider]=useState(false)
  const gallery=room.game==='relay'
  const finished=standing(room)
  // Team results have no ranking to build up to.
  const wait=gallery||room.tiebreak||room.flip?.teams||isTeam(room.game)||room.game==='cross'||room.game==='bill'?0:finale(finished.map(p=>p.score)).winner
  const high=Math.max(0,...finished.map(p=>p.score))
  const winners=finished.filter(p=>room.tiebreak?room.tiebreak.leaders.includes(p.id):high>0&&p.score===high)
  const host=room.me==='host'
  const away=room.players.filter(p=>!p.left&&!p.connected)
  const needsSongs=!!room.playlist&&(host||room.hosting)&&!room.display&&!hasSongs(room)
  const review=!!room.waitingCount||needsSongs
  const ready=room.players.filter(p=>p.connected).length>=games[room.game].min
  const board=useFit(host&&!room.display,'final')
  return <div className="match-frame"><main ref={board} className={'room results'+(wait?' finale':'')} style={wait?{'--winner':wait+'s'} as CSSProperties:undefined}>
    {(winners.length>0||gallery||isTeam(room.game))&&<div className="confetti" aria-hidden="true">{Array.from({length:42},(_,i)=><i key={i} style={{left:(i*17.53%100)+'%',animationDelay:wait+(i%11)*.13+'s'}}/>)}</div>}
    <Outcome room={room} winners={winners}/>
    <AutoNext room={room} busy={busy} action={action}/>
    <TiebreakRecap room={room}/>
    <TournamentResult room={room}/>
    {Extra&&(gallery||!!room.mutual?.length)&&<Extra room={room} action={action} busy={busy}/>}
    {/* Nobody is ranked in a team game, so show who pulled it off.
        The picture boards need the space for themselves. */}
    {isTeam(room.game)&&!['lens','mosaic','plot'].includes(room.game)&&finished.length>1&&<ul className="crew" aria-label="The team">{finished.map(p=>
      <li key={p.id} className={p.id===room.me?'mine':undefined}><Avatar index={p.avatar} size={44}/><b>{p.name}</b></li>)}</ul>}
    <GroupPrompt room={room}/>
    <NightSummary room={room} busy={busy} action={action}/>
    <ArrivalCount room={room}/>
    {away.length>0&&(host||room.me===room.remote)&&<p role="status">{away.length===1?away[0].name+' is reconnecting. Their seat is saved.':away.length+' players are reconnecting. Their seats are saved.'}</p>}
    {!review&&(host||room.me===room.remote)&&<QuizSupply room={room} widen={widen} change={allowWider}/>}
    {(host||room.me===room.remote)?<div className="result-actions">
      {review?<button className={room.queue.length&&!needsSongs?'secondary':'primary'} disabled={busy} onClick={()=>action({type:'lobby'})}><Users/>{needsSongs?'Review playlist':'Let the new players in'}</button>:<>
        <button className="secondary" disabled={busy} onClick={()=>action({type:'lobby'})}><ArrowLeft/>Back to lobby</button>
        <button className={room.queue.length?"secondary":"primary"} disabled={!ready||busy} onClick={()=>action({type:'start',intro:true,widen:widen||undefined,restartPack:replayPack(room)})}><RotateCcw/>{replayPack(room)?'Replay pack':'Play again'}</button>
      </>}
    </div>:<p>{room.hostOffline?'Host reconnecting…':'Waiting for the host…'}</p>}
  </main></div>
}
