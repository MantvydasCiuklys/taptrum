import {lazy,Suspense,useEffect,useState} from 'react'
import {ArrowRight,Check,ChevronRight,Crown,Heart,ListMusic,ListPlus,Trophy,Users} from 'lucide-react'
import {Awards,TournamentPanel,TournamentResult} from './GameNight'
import {Modal,ModalTitle} from './Dialog'
import {Face, type Props} from './players'
import {GameArt} from './GameArt'
import {games,isTeam} from './games'
import type {Room} from './protocol'
import './night.css'

import type {Pane} from './NightQueue'
import ErrandButton from './Errands'

// Keep the game search index, saved-lineup editor and sharing tools off
// the critical path for a player who scanned the QR and just wants to play.
const Lineups=lazy(()=>import('./Lineups'))
const Planner=lazy(()=>import('./NightQueue'))
const Arrival=lazy(()=>import('./LineupSharing').then(module=>({default:module.LineupArrival})))
function LineupArrival({family}:{family:boolean}){
  const [linked,update]=useState(()=>location.hash.startsWith('#lineup='))
  useEffect(()=>{
    const sync=()=>update(location.hash.startsWith('#lineup='))
    window.addEventListener('hashchange',sync)
    return ()=>window.removeEventListener('hashchange',sync)
  },[])
  return linked?<Suspense fallback={null}><Arrival family={family}/></Suspense>:null
}
function Queue(props:Props&{view:Pane;open:(p:Pane)=>void}){
  return <Suspense fallback={<p role="status">Opening game queue…</p>}><Planner {...props}/></Suspense>
}
const admin=(room:Room)=>room.me==='host'||room.me===room.remote

function Standings({room}:{room:Room}){
  const {games:results,wins}=room.night
  const leaders=room.players.filter(p=>!p.left).sort((a,b)=>(wins[b.id]||0)-(wins[a.id]||0))
  const most=wins[leaders[0]?.id]||0
  return <div className="standings">
    <TournamentResult room={room}/>
    <p>Finish first with at least one point to earn a win. Tied leaders can share a win or play sudden death.</p>
    <div className="night-scores">
      {leaders.map(p=><div key={p.id} className={p.id===room.me?'mine':''}>
        <Face player={p} small/>
        {most>0&&wins[p.id]===most&&<Crown/>}
        <b>{wins[p.id]||0}</b><span>{wins[p.id]===1?'win':'wins'}</span>
      </div>)}
    </div>
    <Awards room={room}/>
    <h3>Recently played</h3>
    <div className="night-history">
      {results.map(result=>{
        const names=result.winners.map(id=>room.players.find(p=>p.id===id)?.name).filter(Boolean)
        const departed=(result.winnerCount??names.length)-names.length
        const label=isTeam(result.game)?'Team game':result.game==='relay'?'Gallery':
          names.length?names.join(', ')+(departed>0?' + '+departed+' more':''):
          departed>1?'Winners left':departed===1?'Winner left':'No winner'
        return <div key={result.number}>
          <GameArt id={result.game}/><strong>{games[result.game].title}</strong><span>{label}
            {result.clubWinner!=null&&<small className="cup-history">{result.clubWinner<0?'Both teams':result.clubWinner?'Blue':'Gold'} +1</small>}
          </span>
        </div>
      })}
    </div>
  </div>
}

export function NightButton(props:Props){
  const {room}=props
  const [panel,setPanel]=useState<Pane|null>(null)
  const back=()=>setPanel('queue')
  const control=admin(room)
  const selected=room.nomination
  const number=room.queue.length
  const requests=room.suggestions.reduce((sum,s)=>sum+s.votes,0)
  const close=()=>setPanel(null)
  const done=(finish:()=>void)=><button className="primary night-done" onClick={finish}>Done<Check/></button>
  return <>
    <LineupArrival family={!!room.family}/>
    <button className="secondary small open-night" aria-label={control?'Game queue':'Suggest a game'}
      onClick={()=>setPanel('queue')}>
      {control?<ListPlus/>:selected?<Check/>:<Heart/>}
      <span>{control?'Queue':selected?'Your suggestion':'Suggest a game'}</span>
      {number>0?<b>{number}</b>:requests>0&&control?<i aria-label="New suggestions"/>:null}
    </button>
    {(panel==='mix'||panel==='lists')?<Modal key={panel} className="night" close={back}>
      <Suspense fallback={<ModalTitle>Opening lineups…</ModalTitle>}><Lineups {...props} kind={panel} back={back}/></Suspense>
    </Modal>:panel==='skips'?<Modal key={panel} className="night planner" close={back} pinned tools={done(back)}>
      <ModalTitle>Skip tonight</ModalTitle>
      <Queue {...props} view={panel} open={setPanel}/>
    </Modal>:panel&&<Modal className="night planner" close={close} pinned tools={<>
      <div className="night-tabs">
        <button aria-pressed={panel==='queue'} onClick={back}><ListMusic/>Queue</button>
        {(room.phase==='lobby'||room.night.tournament)&&<button aria-pressed={panel==='teams'} onClick={()=>setPanel('teams')}><Users/>Teams</button>}
        {room.night.played>0&&<button aria-pressed={panel==='standings'} onClick={()=>setPanel('standings')}><Trophy/>Standings</button>}
      </div>
      {done(close)}
    </>}>
      <ModalTitle>Game night</ModalTitle>
      {panel==='queue'?<Queue {...props} view={panel} open={setPanel}/>:panel==='teams'?<TournamentPanel {...props}/>:<Standings room={room}/>}
    </Modal>}
  </>
}

export function NightSummary(props:Props){
  const {room,action,busy}=props
  const control=admin(room)
  const next=room.queue[0]
  const [show,setShow]=useState(false)
  const latest=room.suggestions.find(s=>!room.excluded?.includes(s.game))
  return <section className="night-summary">
    {next&&<button className="up-next" disabled={busy||!control} onClick={()=>action({type:'nextGame'})}>
      <GameArt id={next}/><span>Up next<b>{games[next].title}</b>
        {control&&room.excluded?.includes(next)&&<small className="queue-skip">Skipped tonight</small>}
      </span>
      {control&&<ArrowRight/>}
    </button>}
    {!next&&latest&&control&&<span className="guest-pick">{latest.votes} {latest.votes===1?'vote':'votes'} for {games[latest.game].title}</span>}
    <div>
      <NightButton {...props}/>
      {(room.night.played>1||!!room.night.awards?.length)&&<button className="text-button" onClick={()=>setShow(true)}>
        <Trophy/>{room.night.awards?.length?'Standings & awards':'Standings'}<ChevronRight/>
      </button>}
    </div>
    {room.errands&&<ErrandButton {...props}/>}
    {show&&<Modal className="night" close={()=>setShow(false)} pinned>
      <ModalTitle>Tonight’s standings</ModalTitle>
      <Standings room={room}/>
    </Modal>}
  </section>
}
