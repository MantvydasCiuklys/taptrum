import {lazy,Suspense,useEffect,useState} from 'react'
import {ArrowRight,Check,ChevronRight,Crown,Heart,ListMusic,ListPlus,Presentation,Trophy,Users} from 'lucide-react'
import {TournamentPanel,TournamentResult} from './GameNight'
import Avatar from './Avatar'
import {teamNames} from '../shared/teams.mjs'
import {AllTime} from './AllTime'
import {Recap} from './Recap'
import {saver} from './groups'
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
const NextPicks=lazy(()=>import('./NightPicks'))
const Lineups=lazy(()=>import('./Lineups'))
const Planner=lazy(()=>import('./NightQueue'))
const HistoryLineup=lazy(()=>import('./LineupSharing').then(module=>({default:module.HistoryLineup})))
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
const admin=(room:Room)=>!room.display&&(room.me==='host'||room.me===room.remote||room.hosting)

function Standings({room,busy,action,close}:Props&{close:()=>void}){
  const [allTime,setAllTime]=useState(!room.night.played)
  const played=room.night.played>0
  return <div className="standings">
    {room.group&&played&&<div className="night-tabs" role="group" aria-label="Which standings">
      <button aria-pressed={!allTime} onClick={()=>setAllTime(false)}>Tonight</button>
      <button aria-pressed={allTime} onClick={()=>setAllTime(true)}>All time</button>
    </div>}
    {!allTime&&played&&admin(room)&&(room.me==='host'||room.hosting)&&
      (!room.tiebreak||room.tiebreak.stage==='done')&&room.flow?.kind!=='ready'&&
      <button type="button" className="secondary present-night" disabled={busy}
        onClick={()=>action({type:'highlight',page:'night'})} aria-haspopup="dialog">
        <Presentation/>{room.tvConnected?'Show highlights on TV':'Present highlights'}<ChevronRight/>
      </button>}
    {room.group&&(allTime||!played)?<AllTime room={room}/>:<Tonight room={room}/>}
    {room.canSaveGroup&&<button className="secondary save-night" onClick={()=>{close();saver.set(true)}}><Users/>Save this group</button>}
  </div>
}

export function Tonight({room,ended}:{room:Room;ended?:boolean}){
  const {games:results,wins}=room.night
  const leaders=room.players.filter(p=>!p.left).sort((a,b)=>(wins[b.id]||0)-(wins[a.id]||0))
  const most=wins[leaders[0]?.id]||0
  // A long tail of zeros pushes the awards off the screen.
  const none=leaders.filter(p=>!wins[p.id]&&p.id!==room.me)
  const rest=leaders.length>6&&none.length>2?none:[]
  const shown=leaders.filter(p=>!rest.includes(p))
  return <>
    <TournamentResult room={room}/>
    {!ended&&<p>Finish first with at least one point to earn a win. Tied leaders can share a win or play sudden death. In team games, everyone on the winning side earns a win.</p>}
    <div className="night-scores">
      {shown.map(p=><div key={p.id} className={p.id===room.me?'mine':''}>
        <Face player={p} small/>
        {most>0&&wins[p.id]===most&&<Crown aria-label="Most wins"/>}
        <b>{wins[p.id]||0}</b><span>{wins[p.id]===1?'win':'wins'}</span>
      </div>)}
      {rest.length>0&&<div className="winless"><span className="winless-faces">{rest.map(p=><Avatar key={p.id} index={p.avatar} size={30}/>)}</span><span>No wins yet</span></div>}
    </div>
    <Recap room={room}/>
    <h3>Recently played</h3>
    <div className="night-history">
      {results.map(result=>{
        const names=result.winners.map(id=>room.players.find(p=>p.id===id)?.name).filter(Boolean)
        const departed=(result.winnerCount??names.length)-names.length
        const label=isTeam(result.game)?'Team game':result.game==='relay'?'Gallery':
          names.length?names.join(', ')+(departed>0?' + '+departed+' more':''):
          departed>1?'Winners left':departed===1?'Winner left':'No winner'
        return <div key={result.number}>
          <GameArt id={result.game} size="thumb"/><strong>{games[result.game].title}</strong><span>{label}
            {result.clubWinner!=null&&<small className="cup-history">{result.clubWinner<0?'Both teams':teamNames[result.clubWinner]} +1</small>}
          </span>
        </div>
      })}
    </div>
    {admin(room)&&!!results.length&&<Suspense fallback={null}>
      <HistoryLineup ids={results.map(result=>result.game).reverse()} family={!!room.family}/>
    </Suspense>}
  </>
}

export function NightButton(props:Props&{browse?:boolean}){
  const {room}=props
  const [panel,setPanel]=useState<Pane|null>(null)
  const back=()=>setPanel('queue')
  const control=admin(room)
  const teams=!!room.night.tournament||control&&room.phase==='lobby'&&!room.sharedPhone
  const standings=!!(room.night.played||room.group)
  const selected=room.nomination
  const number=room.queue.length
  const requests=room.suggestions.reduce((sum,s)=>sum+s.votes,0)
  const close=()=>setPanel(null)
  const done=(finish:()=>void)=><button className="primary night-done" onClick={finish}>Done<Check/></button>
  if(room.display)return null
  return <>
    <LineupArrival family={!!room.family}/>
    <button className="secondary small open-night" aria-label={control?'Game queue':props.browse?'All games':'Suggest a game'}
      onClick={()=>setPanel('queue')}>
      {props.browse?<><span>All games</span><ChevronRight/></>:<>
        {control?<ListPlus/>:selected?<Check/>:<Heart/>}
        <span>{control?'Queue':selected?'Your suggestion':'Suggest a game'}</span>
      </>}
      {number>0&&control?<b>{number}</b>:requests>0&&control?<b className="asked" aria-label={requests+(requests===1?' suggestion':' suggestions')} role="img"><Heart/>{requests}</b>:null}
    </button>
    {(panel==='mix'||panel==='lists')?<Modal key={panel} className="night" close={back}>
      <Suspense fallback={<ModalTitle>Opening lineups…</ModalTitle>}><Lineups {...props} kind={panel} back={back}/></Suspense>
    </Modal>:panel==='skips'?<Modal key={panel} className="night planner" close={back} pinned tools={done(back)}>
      <ModalTitle>Skip tonight</ModalTitle>
      <Queue {...props} view={panel} open={setPanel}/>
    </Modal>:panel&&<Modal className={'night planner'+(panel==='standings'?' recap-night':'')} close={close} pinned tools={<>
      {(teams||standings)&&<div className="night-tabs" role="group" aria-label="Game night">
        <button aria-pressed={panel==='queue'} onClick={back}><ListMusic/>Queue</button>
        {teams&&<button aria-pressed={panel==='teams'} onClick={()=>setPanel('teams')}><Users/>Teams</button>}
        {standings&&<button aria-pressed={panel==='standings'} onClick={()=>setPanel('standings')}><Trophy/>Standings</button>}
      </div>}
      {done(close)}
    </>}>
      <ModalTitle>Game night</ModalTitle>
      {panel==='queue'?<Queue {...props} view={panel} open={setPanel}/>:panel==='teams'?<TournamentPanel {...props}/>:<Standings {...props} close={close}/>}
    </Modal>}
  </>
}

export function NightSummary(props:Props){
  const {room,action,busy}=props
  const control=admin(room)
  const next=room.queue[0]
  const [show,setShow]=useState(false)
  if(room.display)return next?<section className="night-summary"><p>Up next · {games[next].title}</p></section>:null
  return <section className="night-summary">
    {next&&<button className="up-next" disabled={busy||!control} onClick={()=>action({type:'nextGame',begin:true})}>
      <GameArt id={next} size="thumb"/><span>Up next<b>{games[next].title}</b>
        {control&&room.excluded?.includes(next)&&<small className="queue-skip">Skipped tonight</small>}
      </span>
      {control&&<ArrowRight/>}
    </button>}
    {!next&&control&&!room.sharedPhone&&<Suspense fallback={null}><NextPicks {...props}/></Suspense>}
    <div>
      <NightButton {...props}/>
      {(room.night.played>1||room.group||!!room.night.awards?.length)&&<button className="text-button" onClick={()=>setShow(true)}>
        <Trophy/>{room.night.awards?.length?'Standings & awards':'Standings'}<ChevronRight/>
      </button>}
      {room.canSaveGroup&&<button className="text-button save-night" onClick={()=>saver.set(true)}><Users/>Save this group</button>}
    </div>
    {room.errands&&<ErrandButton {...props}/>}
    {show&&<Modal className="night" close={()=>setShow(false)} pinned>
      <ModalTitle>{room.group?.name??'Tonight’s standings'}</ModalTitle>
      <Standings {...props} close={()=>setShow(false)}/>
    </Modal>}
  </section>
}
