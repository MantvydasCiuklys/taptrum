import {useState} from 'react'
import {ArrowLeft,Bookmark,MinusCircle,ArrowDown, ArrowRight, ArrowUp, Check, ChevronRight, Crown, Heart, ListMusic, ListPlus, Plus, Search, Shuffle, Trophy, X} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {Face, type Props} from './players'
import {GameArt} from './GameArt'
import {games,isTeam} from './games'
import {searchGames} from './discovery'
import type {Game,Room} from './protocol'
import './night.css'

import Lineups from './Lineups.tsx'
import {MAX,connected,lengthOf,minutes,durationText} from './lineups'
const admin=(room:Room)=>room.me==='host'||room.me===room.remote

function Standings({room}:{room:Room}){
  const {games:results,wins}=room.night
  const leaders=room.players.filter(p=>!p.left).sort((a,b)=>(wins[b.id]||0)-(wins[a.id]||0))
  const most=wins[leaders[0]?.id]||0
  return <div className="standings">
    <p>Finish first with at least one point to get a win. Tied winners each get a win.</p>
    <div className="night-scores">
      {leaders.map(p=><div key={p.id} className={p.id===room.me?'mine':''}>
        <Face player={p} small/>
        {most>0&&wins[p.id]===most&&<Crown/>}
        <b>{wins[p.id]||0}</b><span>{wins[p.id]===1?'win':'wins'}</span>
      </div>)}
    </div>
    <h3>Recently played</h3>
    <div className="night-history">
      {results.map(result=>{
        const names=result.winners.map(id=>room.players.find(p=>p.id===id)?.name).filter(Boolean)
        const departed=(result.winnerCount??names.length)-names.length
        const label=isTeam(result.game)?'Team game':result.game==='relay'?'Gallery':
          names.length?names.join(', ')+(departed>0?' + '+departed+' more':''):
          departed>1?'Winners left':departed===1?'Winner left':'No winner'
        return <div key={result.number}>
          <GameArt id={result.game}/><strong>{games[result.game].title}</strong><span>{label}</span>
        </div>
      })}
    </div>
  </div>
}

type Pane='queue'|'standings'|'skips'|'lists'|'mix'
function Queue({room,busy,action,view,open}:Props&{view:Pane;open:(p:Pane)=>void}){
  const {queue,nomination}=room
  const skip=view==='skips'
  const control=admin(room)&&!skip
  const [query,search]=useState('')
  const ids=searchGames(query)
  const count=connected(room)
  const full=queue.length>=MAX
  const votes=(id:Game)=>room.suggestions.find(s=>s.game===id)?.votes??0
  const update=(games:Game[])=>action({type:'queue',games})
  function swap(i:number,j:number){
    const updated=[...queue]
    updated[i]=queue[j]; updated[j]=queue[i]
    update(updated)
  }
  const options=skip?ids:ids.slice().sort((a,b)=>votes(b)-votes(a))
  return <>
    {skip?<div className="skip-intro">
      <p>Tap a game to leave it out of Quick mix. The host sees which games to skip, without names, and can still choose games manually.</p>
      <div><b>{room.skipped?.length??0} skipped</b><button className="text-button" disabled={busy||!room.skipped?.length}
        onClick={()=>action({type:'skipTonight',game:null})}>Clear all</button></div>
    </div>:<>
    <div className="queue-title">
      <h3>Up next <span>{queue.length} / {MAX}{queue.length?' · '+durationText(lengthOf(queue,count),'~'):''}</span></h3>
      {control&&!full&&<button className="text-button" disabled={busy} onClick={()=>open('mix')}><Shuffle/>Quick mix</button>}
    </div>
    {queue.length?<div className="queue-list" aria-live="polite">
      {queue.map((id,i)=><div key={i}>
        <strong className="order">{i+1}</strong>
        <GameArt id={id}/><b>{games[id].title}
          {control&&room.excluded?.includes(id)&&<small className="queue-skip">Skipped tonight</small>}
        </b>
        {control&&<>
          <button className="icon" aria-label={'Move '+games[id].title+' up'} disabled={busy||i===0} onClick={()=>swap(i,i-1)}><ArrowUp/></button>
          <button className="icon" aria-label={'Move '+games[id].title+' down'} disabled={busy||i===queue.length-1} onClick={()=>swap(i,i+1)}><ArrowDown/></button>
          <button className="icon" aria-label={'Remove '+games[id].title} disabled={busy} onClick={()=>update(queue.filter((_,index)=>index!==i))}><X/></button>
        </>}
      </div>)}
    </div>:<p>{control?'Line up games for this room. Quick mix builds a lineup to fit your time.':'The host hasn’t queued a game yet.'}</p>}
    <div className="lineup-actions">
      {control&&<button className="secondary small" onClick={()=>open('lists')}><Bookmark/>Saved lineups</button>}
      {room.me!=='host'&&<button className="secondary small" onClick={()=>open('skips')}><MinusCircle/>Skip tonight{room.skipped?.length?' · '+room.skipped.length:''}</button>}
    </div>
    </>}
    {control&&full?<p className="full">Queue full. Remove a game to add another.</p>:<>
      {!skip&&<h3>{control?'Add games':'Make a suggestion'}</h3>}
      {!control&&!skip&&<p>{nomination?'You suggested '+games[nomination].title+'. Tap again to undo.':'Tap a game to suggest it to the host.'}</p>}
      <label className="night-search">
        <Search/><input placeholder="Find a game" aria-label="Find a game" type="search" value={query} onChange={e=>search(e.target.value)}/>
      </label>
      <div className="night-list">{options.map(id=>{
        const g=games[id]
        const passed=room.skipped?.includes(id)
        const suggested=skip?!!passed:nomination===id
        const excluded=control?room.excluded?.includes(id):passed
        const short=count>0&&g.min>count
        const label=skip?(passed?'Allow ':'Skip '):control?'Add ':suggested?'Withdraw suggestion for ':'Suggest '
        return <button key={id} disabled={busy} className={suggested?'chosen-game':''}
          aria-label={label+g.title} aria-pressed={!control?suggested:undefined}
          onClick={()=>skip?action({type:'skipTonight',game:id}):control?update([...queue,id]):action({type:'nominate',game:suggested?null:id})}>
          <GameArt id={id}/>
          <div><b>{g.title}</b><span className={short||excluded?'short':''}>{excluded?'Skipped tonight':g.min+'–12 players · '+durationText(minutes(id,count))}</span></div>
          {!skip&&votes(id)>0&&<span className="suggestions"><Heart/>{votes(id)}</span>}
          {control?<Plus/>:suggested?<Check/>:skip?<MinusCircle/>:<Heart/>}
        </button>
      })}</div>
      {!options.length&&<p>No games found. Try a shorter search.</p>}
    </>}
  </>
}

export function NightButton(props:Props){
  const {room}=props
  const [panel,setPanel]=useState<Pane|null>(null)
  const back=()=>setPanel('queue')
  const control=admin(room)
  const selected=room.nomination
  const number=room.queue.length
  const requests=room.suggestions.reduce((sum,s)=>sum+s.votes,0)
  return <>
    <button className="secondary small open-night" aria-label={control?'Game queue':'Suggest a game'}
      onClick={()=>setPanel('queue')}>
      {control?<ListPlus/>:selected?<Check/>:<Heart/>}
      <span>{control?'Queue':selected?'Your suggestion':'Suggest a game'}</span>
      {number>0?<b>{number}</b>:requests>0&&control?<i aria-label="New suggestions"/>:null}
    </button>
    {(panel==='mix'||panel==='lists')?<Modal key={panel} className="night" close={back}>
      <Lineups {...props} kind={panel} back={back}/>
    </Modal>:panel==='skips'?<Modal key={panel} className="night" close={back}>
      <button className="text-button return-queue" onClick={back}><ArrowLeft/>Queue</button>
      <ModalTitle>Skip tonight</ModalTitle>
      <Queue {...props} view={panel} open={setPanel}/>
      <div className="night-close"><button className="primary" onClick={back}>Done<Check/></button></div>
    </Modal>:panel&&<Modal className="night" close={()=>setPanel(null)}>
      <ModalTitle>Game night</ModalTitle>
      {room.night.played>0&&<div className="night-tabs">
        <button aria-pressed={panel==='queue'} onClick={()=>setPanel('queue')}><ListMusic/>Queue</button>
        <button aria-pressed={panel==='standings'} onClick={()=>setPanel('standings')}><Trophy/>Standings</button>
      </div>}
      {panel==='queue'?<Queue {...props} view={panel} open={setPanel}/>:<Standings room={room}/>}
      <div className="night-close">
        <button className="primary" onClick={()=>setPanel(null)}>Done<Check/></button>
      </div>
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
      {room.night.played>1&&<button className="text-button" onClick={()=>setShow(true)}><Trophy/>Standings<ChevronRight/></button>}
    </div>
    {show&&<Modal className="night" close={()=>setShow(false)}>
      <ModalTitle>Tonight’s standings</ModalTitle>
      <Standings room={room}/>
    </Modal>}
  </section>
}
