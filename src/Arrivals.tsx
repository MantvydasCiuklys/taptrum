import {lazy,Suspense,useState} from 'react'
import {ArrowRight, Check, CheckCircle2, ChevronDown, Crown, Radio, LogOut, QrCode, UserMinus, UsersRound} from 'lucide-react'
import Avatar from './Avatar'
import {Modal,ModalTitle} from './Dialog'
import {atCapacity,Face,type Props} from './players'
import {games,rulesFor} from './games'
import {QuizArt} from './play/QuizArt'
import type {Held,Reservation,Room} from './protocol'
import './arrivals.css'

const JoinCard=lazy(async()=>({default:(await import('./JoinCard')).JoinCard}))

function arrivalLabel(room:Room){
  const n=room.waitingCount??0
  const joining=room.joiningCount??0
  const soon=room.phase==='intro'?'round 1':'next round'
  const held=n+' '+(n===1?'seat':'seats')+' saved'
  if(joining===n)return n+' '+(n===1?'player':'players')+' joining '+soon
  if(joining)return held+' · '+joining+' joining '+soon
  return room.lateJoin?held:held+' for the next game'
}

export function ArrivalCount({room}:{room:Room}){
  if(!room.waitingCount)return null
  return <div className="arrival-count" role="status"><UsersRound/>{arrivalLabel(room)}</div>
}

export function RemovePlayer({room,action,busy,done}:Props&{done?:()=>void}){
  if(room.pausedMs||!['play','reveal'].includes(room.phase)||room.tiebreak||
      !room.players.some(p=>!p.left&&p.id!==room.me))return null
  return <PlayerRemoval key={room.gameInstance} room={room} action={action} busy={busy} done={done}/>
}

function PlayerRemoval({room,action,busy,done}:Props&{done?:()=>void}){
  const [managing,manage]=useState(false)
  const [leaving,remove]=useState('')
  const others=room.players.filter(p=>!p.left&&p.id!==room.me)
  const chosen=others.find(p=>p.id===leaving)
  const close=()=>{manage(false);remove('')}
  return <>
    <button className="text-button remove-player" onClick={()=>manage(true)}><UserMinus/>Remove a player</button>
    {managing&&<Modal pinned close={close} className="remove-dialog">
      <ModalTitle>{chosen?'Remove '+chosen.name+'?':'Remove a player'}</ModalTitle>
      <p>{chosen?'They’ll lose their score. '+(room.locked?'The room will stay locked. Unlock it to let them join again.':'They can join again with the room code.'):
        'Choose a player. You’ll confirm before anyone leaves.'}</p>
      {chosen?<div className="dialog-actions">
        <button className="secondary" onClick={()=>remove('')}>Cancel</button>
        <button className="primary danger" disabled={busy} onClick={()=>action({type:'kick',id:chosen.id},()=>{close();done?.()})}>Remove player</button>
      </div>:<div className="pass-on"><div>{others.map(p=><button key={p.id} className="secondary"
        onClick={()=>remove(p.id)}><Face player={p} small/></button>)}</div></div>}
    </Modal>}
  </>
}

export function Invite({room,action,busy}:Props){
  const [open,toggle]=useState(false)
  const close=()=>toggle(false)
  const n=room.waitingCount??0
  const soon=room.lateJoin?'round':'game'
  const dropIn=!games[room.game].seconds&&room.phase==='play'
  const full=atCapacity(room)
  return <>
    <button className="invite-button" onClick={()=>toggle(true)} aria-label={(full?'Rejoin room ':'Invite to room ')+room.code} title="Invite or remove players">
      <QrCode/><span>{room.hosting?full?'Rejoin room ':'Invite to room ':''}{room.code}</span>
      {n>0&&<b role="img" aria-label={arrivalLabel(room)}>{n}</b>}
    </button>
    {open&&<Modal close={close} className="invite-now">
      <ModalTitle>{full?'Room full':dropIn?'Join '+games[room.game].title:'Join next '+soon}</ModalTitle>
      <p>{full?'All 12 seats are taken. Lost your seat? Scan and enter the same name to come back.':dropIn?'Scan or open the link to play right away.':'Scan or open the link to '+(room.lateJoin?'join from the next round.':'save a spot for the next game.')}</p>
      <Suspense fallback={<p role="status">Getting the room code…</p>}>
        <JoinCard room={room} compact/>
      </Suspense>
      <ArrivalCount room={room}/>
      <RemovePlayer room={room} action={action} busy={busy} done={close}/>
    </Modal>}
  </>
}

// A guest lost their phone's seat and is asking for it from another one.
// The host can see who is holding that phone, which the server can't.
export function ComingBack({room,action,busy}:Props){
  const player=room.returning?.[0]
  if(!player)return null
  const answer=(allow:boolean)=>action({type:'letBack',id:player.id,allow})
  return <div className="coming-back" role="alertdialog" aria-label={player.name+' wants to rejoin'}>
    <Avatar index={player.avatar} size={40}/>
    <p><strong>{player.name} is on another phone</strong><span>Let them back in with their score?</span></p>
    <div><button className="secondary small" disabled={busy} onClick={()=>answer(false)}>No</button>
      <button className="primary small" disabled={busy} onClick={()=>answer(true)}><Check/>Let in</button></div>
  </div>
}

export function HostAway({room,action,busy}:Props){
  const [hidden,hide]=useState(false)
  if(hidden)return null
  return <div className="coming-back" role="region" aria-label="Host offline">
    <p><strong>{room.hostAway==='screen'?'The big screen is offline':'The host is offline'}</strong><span>Take over and keep playing on your phones?</span></p>
    <div><button className="secondary small" onClick={()=>hide(true)}>Wait</button>
      <button className="primary small" disabled={busy} onClick={()=>action({type:'takeHost'})}>I’ll host</button></div>
  </div>
}

// A host on their own phone can go home without ending everyone's night.
// held: opening this dialog stopped the clock, so leaving starts it again.
export function PassOn({room,action,busy,held}:Props&{held:boolean}){
  const [chosen,choose]=useState('')
  const heirs=room.players.filter(p=>p.connected&&!p.left&&p.id!==room.me)
  const heir=heirs.find(p=>p.id===chosen)
  if(!heirs.length)return null
  const screen=!room.hosting
  return <div className="pass-on">
    <h3>{screen?'Leave and keep the room going on phones':'Leave and let someone else host'}</h3>
    <div>{heirs.map(p=><button key={p.id} className="secondary" disabled={busy} aria-pressed={p===heir}
      onClick={()=>choose(p===heir?'':p.id)}><Face player={p} small/></button>)}</div>
    {heir&&<button className="primary pass-now" disabled={busy}
      onClick={()=>action({type:'passHost',id:heir.id,resume:held||undefined},()=>{if(!screen)action({type:'leave'})})}><ArrowRight/>Leave and make {heir.name} the host</button>}
  </div>
}

export function OpenRoom({room,busy,open,dismiss}:{room:Held;busy:boolean;open:()=>void;dismiss:()=>void}){
  return <div className="coming-back" role="region" aria-label="Open room">
    <img alt="" src={'/games/720/'+room.game+'.webp'}/>
    <p><strong>Room {room.code} is still open</strong><span>{room.host?'You’re hosting ':'You’re playing '}{games[room.game].title}</span></p>
    <div><button className="secondary small" onClick={dismiss}>Dismiss</button>
      <button className="primary small" disabled={busy} onClick={open}>Return</button></div>
  </div>
}

type Live = NonNullable<Reservation['live']>

function TryQuestion({quiz,paused}:{quiz:NonNullable<Live['quiz']>;paused?:boolean}){
  const [pick,select]=useState<number>()
  const {correct,credit,percentages,years}=quiz
  const locked=correct!==undefined
  const right=(i:number)=>locked&&(i===correct||!!years&&years[i]===years[correct])
  const note=paused?'Round paused':locked?
    pick!==undefined&&right(pick)?'You got it!':years?'Earliest year · '+years[correct]:'Answer revealed':
    pick!==undefined?'Your pick is private. Tap to change it.':'Play along for fun. Your pick is private.'
  const layout=quiz.choices.some(choice=>/\S{15}/u.test(choice))?'long':
    quiz.choices.every(choice=>choice.length<=24&&!/\S{12}/u.test(choice))?'short':''
  return <section className="watch-quiz">
    {quiz.period&&<span className="watch-period">Pick the top response · {quiz.period}</span>}
    <h3><QuizArt id={quiz.quizArt}/>{quiz.question}</h3>
    <div className={'watch-options '+layout}>{quiz.choices.map((choice,i)=><button disabled={paused||locked} aria-pressed={pick===i} key={i}
      className={right(i)?'correct':''} onClick={()=>select(i)}>
      <span>{choice}</span>
      {pick===i&&<i>{locked?'Your pick':<Check aria-hidden/>}</i>}
      {locked&&<b>
        {right(i)&&<CheckCircle2 aria-label="Correct"/>}
        {years?.[i]??(percentages?percentages[i]+'%':null)}
      </b>}
    </button>)}</div>
    <small role="status">{note}</small>
    {quiz.fact&&<p>{quiz.fact}</p>}
    {credit&&<p>{credit.note}<span className="watch-credit">{credit.license&&'Adapted from '}
      <a href={credit.url} target="_blank" rel="noopener noreferrer">{credit.source}</a>
      {credit.license&&<> · <a href={credit.license} target="_blank" rel="noopener noreferrer">CC BY 4.0</a></>}
    </span></p>}
  </section>
}

function TryEstimate({card,paused}:{card:NonNullable<Live['estimate']>;paused?:boolean}){
  const [guess,change]=useState('')
  const {correct,unit}=card
  const difference=correct===undefined||!guess?null:Math.abs(Number(guess)-correct)
  return <section className="watch-quiz">
    <h3 id="watch-question">{card.question}</h3>
    {correct===undefined?<label className="watch-estimate">
      <input aria-labelledby="watch-question watch-unit" type="text" inputMode="numeric"
        autoComplete="off" enterKeyHint="done" value={guess} disabled={paused}
        placeholder="Your guess" onChange={e=>change(e.target.value.replace(/\D/g,'').slice(0,6))}
        onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/>
      <span id="watch-unit">{unit}</span>
    </label>:<strong className="watch-value">{correct.toLocaleString()} {unit}</strong>}
    <small role="status">{paused?'Round paused':correct===undefined?'Play along for fun. Your guess is private.':
      difference===null?'Answer revealed':difference===0?'Exactly right!':
      'You guessed '+Number(guess).toLocaleString()+'. Off by '+difference.toLocaleString()+'.'}</small>
    {card.fact&&<p>{card.fact}</p>}
  </section>
}

function LiveScores({live,game}:{live:Live;game:Room['game']}){
  // This is a guess on one phone, never a vote or a room action. Each
  // round gets a fresh component. Only use the public scores already here.
  const [pick,choose]=useState<string>()
  const [all,expand]=useState(false)
  const scores=live.scores??[]
  if(!scores.length)return null
  const leader=scores[0].score
  const ranked=!live.teams&&leader>0&&scores.some(p=>p.score!==leader||p.winner!==scores[0].winner)
  const pair=scores.length===2&&['sync','mime','describe'].includes(game)
  const predict=live.phase==='play'&&!live.teams&&!pair&&scores.length>1&&
    live.round<live.total&&!!games[game].seconds&&game!=='quiz'&&!live.quiz&&!live.estimate
  const selected=scores.find(p=>p.name===pick)
  const judged=live.phase==='reveal'&&!!selected
  const tied=scores[1]?.score===leader
  const note=judged?!leader?'No points yet.':selected.score!==leader?'Your pick was '+selected.name+'.':
    tied?'You picked a joint leader!':'You picked the leader!':
    live.paused?'Round paused':selected?'Your pick is private. Tap again to clear.':'Just for fun. Only you see your pick.'
  if(!predict&&!judged&&leader===0)return <p>{live.phase==='final'?'No points scored':scores.length+' playing'}</p>
  const visible=all?scores:selected&&scores.indexOf(selected)>3?[...scores.slice(0,3),selected]:scores.slice(0,4)
  return <section className="watch-scores">
    <h3>{predict?'Who’ll lead after this round?':live.teams?'Individual points':'Scores'}</h3>
    {(predict||judged)&&<small role="status">{note}</small>}
    {scores[0].winner&&scores.some(player=>!player.winner&&player.score===leader)&&
      <small role="status">A tiebreak settled the win. Points stay the same.</small>}
    <ol aria-label="Live scores">{visible.map(player=>{
      const row=<>
        {ranked&&<span className="watch-rank">{player.winner?<Crown aria-label="Winner"/>:
          scores.findIndex(p=>p.score===player.score&&p.winner===player.winner)+1}</span>}
        <Avatar index={player.avatar} size={26}/><b>{player.name}</b>
        {player===selected&&<CheckCircle2 aria-label="Your pick"/>}
        {!!leader&&<strong>{player.score.toLocaleString()}</strong>}
      </>
      return <li key={player.name}>{predict?
        <button disabled={live.paused} aria-pressed={player===selected}
          onClick={()=>choose(player===selected?undefined:player.name)}>{row}</button>:row}</li>
    })}</ol>
    {scores.length>4&&<button className="watch-more" aria-expanded={all} onClick={()=>expand(!all)}>
      {all?'Show fewer':'Show all '+scores.length+' players'}<ChevronDown/>
    </button>}
  </section>
}

function Spectator({live,game,next}:{live:Live;game:Room['game'];next?:boolean}){
  const label=live.paused?'Paused':live.phase==='intro'?'Learning the rules':live.phase==='reveal'?'Results':live.phase==='final'?live.hold?'Tiebreak':'Final scores':'Live'
  return <section className="watch-live" aria-label="Spectator view">
    <div className="running-now">
      <img alt="" src={'/games/256/'+game+'.webp'}/>
      <div><small role="status"><Radio/>{label}{live.round>0&&live.total>0&&live.phase!=='final'?' · Round '+live.round+' / '+live.total:''}</small>
        <strong>{games[game].title}</strong></div>
    </div>
    {live.quiz&&<TryQuestion key={JSON.stringify([live.round,live.quiz.question,live.quiz.choices])} quiz={live.quiz} paused={live.paused}/>}
    {live.estimate&&<TryEstimate key={live.round} card={live.estimate} paused={live.paused}/>}
    {next&&<p className="running-rules"><b>When you join</b>{rulesFor(game,live.variants)}</p>}
    {live.hold?<p role="status">Final scores coming up</p>:live.scores?.length?
      <LiveScores key={game+live.round+(live.phase==='final'?'end':'')} live={live} game={game}/>:!next&&<p>{live.count} {live.phase==='final'?'played':'playing'} · {games[game].line}</p>}
  </section>
}

export function Reserved({seat,leave}:{seat:Reservation;leave:()=>void}){
  const {guest,live,nextRound}=seat
  const when=nextRound&&live&&live.total>0?'round '+(live.phase==='intro'?1:live.round+1):'next round'
  return <main className="room reserved">
    <div className="in-label"><Avatar index={guest.avatar} size={30}/>{guest.name} · Room {seat.code}</div>
    <h1>{seat.resting?'Your seat is saved':nextRound?'You’ll join '+when:'You’ll join next game'}</h1>
    <p>{seat.resting?'You’re sitting this one out. You’ll be back when the lobby opens.':nextRound?'Keep this page open to join automatically.':'Keep this page open. You’ll join automatically when the lobby opens.'}</p>
    {live?<Spectator live={live} game={seat.game} next={nextRound}/>:<div className="running-now">
      <img alt="" src={'/games/720/'+seat.game+'.webp'}/>
      <div><small>Current game</small><strong>{games[seat.game].title}</strong></div>
    </div>}
    {!live&&nextRound&&<p className="running-rules"><b>When you join</b>{games[seat.game].rules}</p>}
    <button className="text-button" onClick={leave}><LogOut/>Give up my spot</button>
  </main>
}
