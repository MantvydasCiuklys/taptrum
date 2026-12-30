import {useEffect,useEffectEvent,useState} from 'react'
import {ArrowLeft,ArrowRight,Check,Crown,MonitorCheck,Pause,Play,Trophy,WifiOff} from 'lucide-react'
import {highlightPages} from '../shared/highlights.mjs'
import {teamNames} from '../shared/teams.mjs'
import {awards,times} from './awardText'
import Avatar from './Avatar'
import {GameArt} from './GameArt'
import {games} from './games'
import type {Props} from './players'
import type {Room} from './protocol'
import {Modal,ModalTitle} from './Dialog'
import './highlights.css'

type Players=Room['players']
const active=(room:Room)=>room.players.filter(p=>!p.left)
const order=(room:Room)=>highlightPages(room.night,active(room).length) as string[]

function Intro({room}:{room:Room}){
  const {played,games:results,awards:given=[]}=room.night
  const covers=Array.from(new Set(results.map(r=>r.game))).slice(0,3)
  const count=given.filter(award=>award.kind!=='wins').length
  return <div className="highlights-intro">
    <div className="highlights-covers">{covers.map(id=><GameArt key={id} id={id} size="tile" priority/>)}</div>
    <h2>{times(played,'game','games')} together</h2>
    <p>{times(active(room).length,'player','players')}{count?' · '+times(count,'award','awards'):''}
      {covers.length===1?' · '+games[covers[0]].title:''}</p>
  </div>
}
function Scores({room,players,page}:{room:Room;players:Players;page:number}){
  const {wins}=room.night
  const count=(id:string)=>wins[id]??0
  const ranked=players.slice().sort((a,b)=>count(b.id)-count(a.id))
  const best=count(ranked[0]?.id)
  const places=ranked.slice(page*6,page*6+6)
  return <div className="highlights-scores">
    <h2><Trophy/>Tonight’s standings</h2>
    <ol>{places.map(player=>{
      const score=count(player.id)
      const rank=ranked.findIndex(p=>count(p.id)===score)+1
      return <li key={player.id} className={best&&score===best?'top':''}>
        <b>{rank===1&&score>0?<Crown aria-label="First"/>:rank}</b>
        <Avatar index={player.avatar}/><strong>{player.name}</strong>
        <span>{times(score,'win','wins')}</span>
      </li>
    })}</ol>
  </div>
}
function Teams({room}:{room:Room}){
  const tournament=room.night.tournament!
  const [a,b]=tournament.wins
  return <div className="highlights-teams">
    <h2>{a===b?'Teams tied':teamNames[a>b?0:1]+' leads'}</h2>
    <p>{times(tournament.games,'team game','team games')}</p>
    <div>{teamNames.map((name,i)=><div key={name}>
      <strong>{tournament.wins[i]}</strong><span>{name}</span>
    </div>)}</div>
  </div>
}
function Slide({room}:{room:Room}){
  const {highlight:page='night',night}=room
  const players=active(room)
  const award=night.awards?.find(a=>a.kind===page)
  if(award){
    const [title,Icon,detail]=awards[award.kind]
    const winners=players.filter(p=>award.ids.includes(p.id))
    if(winners.length)return <div className="highlights-award">
      <div className="prize-icon"><Icon aria-hidden="true"/></div>
      <h2>{title}</h2>
      <div className="prize-people">{winners.map(p=><div key={p.id}>
        <Avatar index={p.avatar}/><strong>{p.name}</strong>
      </div>)}</div>
      <p>{detail(award.count)}{winners.length===2?' each':''}</p>
    </div>
  }
  if(page==='tournament'&&night.tournament)return <Teams room={room}/>
  if(page.startsWith('places-'))return <Scores room={room} players={players} page={Number(page.slice(7))}/>
  return <Intro room={room}/>
}

export function Highlights({room}:{room:Room}){
  const pages=order(room)
  return <article className="highlights" aria-label="Game night highlights" aria-live="polite" aria-atomic="true">
    <div className="highlight-title">
      <span><img src="/taptrum.svg" alt="Taptrum"/>Game night</span>
      <span>{pages.indexOf(room.highlight!)+1} / {pages.length}</span>
    </div>
    <div key={room.highlight} className="highlight-body"><Slide room={room}/></div>
  </article>
}

export default function Presenter({room,action,busy,offline}:Props&{offline:boolean}){
  const [playing,play]=useState(false)
  const [closing,close]=useState(false)
  const pages=order(room)
  const current=pages.indexOf(room.highlight!)
  const last=current>=pages.length-1
  function jump(page:number){
    play(false)
    if(!busy&&pages[page])action({type:'highlight',page:pages[page]})
  }
  function stop(){
    play(false)
    close(true)
  }
  const dismiss=useEffectEvent(()=>action({type:'highlight',page:null}))
  useEffect(()=>{
    if(closing&&!busy){
      close(false)
      dismiss()
    }
  },[closing,busy])
  const next=pages[current+1]
  const advance=useEffectEvent(()=>action({type:'highlight',page:next}))
  useEffect(()=>{
    if(!playing||!next||busy||room.tvAway)return
    const timer=window.setTimeout(advance,5200)
    return ()=>clearTimeout(timer)
  },[playing,next,busy,room.tvAway])
  useEffect(()=>{
    function keys(event:KeyboardEvent){
      if(event.repeat||event.altKey||event.metaKey||event.ctrlKey)return
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
        event.preventDefault()
        jump(current+(event.key==='ArrowLeft'?-1:1))
      }
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  })
  return <Modal className="presenter" close={stop} pinned
    tools={<span className="presentation-page">{current+1} / {pages.length}</span>}>
    <ModalTitle>Night highlights</ModalTitle>
    <Highlights room={room}/>
    <div className="presenter-status" role="status">
      {offline?<span><WifiOff/>{closing?'Closing when connected…':'Reconnecting…'}</span>:room.tvConnected&&(room.tvAway?<span><WifiOff/>TV reconnecting…</span>:<span><MonitorCheck/>On TV</span>)}
      {room.flow?.kind==='queue'&&room.flow.held&&<span>Queue on hold</span>}
    </div>
    <div className="presenter-controls">
      <button type="button" className="icon secondary" title="Previous" aria-label="Previous highlight"
        disabled={busy||current<=0} onClick={()=>jump(current-1)}><ArrowLeft/></button>
      {!last&&<button type="button" className="secondary" disabled={busy||room.tvAway} onClick={()=>play(!playing)}>
        {playing?<><Pause/>Pause</>:<><Play/>Play all</>}
      </button>}
      <button type="button" className="primary" disabled={busy} onClick={()=>last?stop():jump(current+1)}>
        {last?<>Done<Check/></>:<>Next<ArrowRight/></>}
      </button>
    </div>
  </Modal>
}
