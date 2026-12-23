import {useLayoutEffect,useRef,useState} from 'react'
import {Bookmark,MinusCircle,ArrowDown, ArrowRight, ArrowUp, Check, ChevronRight, Crown, Heart, ListMusic, ListPlus, Plus, Search, Shuffle, Trophy, Users, X} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import Avatar from './Avatar'
import {Face, type Props} from './players'
import {GameArt} from './GameArt'
import {games,isTeam} from './games'
import {searchGames} from './discovery'
import type {Game,Room} from './protocol'
import './night.css'

import {AllTime} from './AllTime'
import {Recap} from './Recap'
import {saver} from './groups'
import Lineups from './Lineups.tsx'
import {MAX,connected,lengthOf,minutes,mixQueue,durationText} from './lineups'
const admin=(room:Room)=>room.me==='host'||room.me===room.remote

function Standings({room,close}:{room:Room;close:()=>void}){
  const [allTime,setAllTime]=useState(!room.night.played)
  const played=room.night.played>0
  return <div className="standings">
    {room.group&&played&&<div className="night-tabs" role="group" aria-label="Which standings">
      <button aria-pressed={!allTime} onClick={()=>setAllTime(false)}>Tonight</button>
      <button aria-pressed={allTime} onClick={()=>setAllTime(true)}>All time</button>
    </div>}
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
    {!ended&&<p>Finish first with at least one point to earn a win. Tied leaders each get a win.{room.teams?" In team games, the whole winning team does.":""}</p>}
    <div className="night-scores">
      {shown.map(p=><div key={p.id} className={p.id===room.me?'mine':''}>
        <Face player={p} small/>
        {most>0&&wins[p.id]===most&&<Crown/>}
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
          <GameArt id={result.game} size="thumb"/><strong>{games[result.game].title}</strong><span>{label}</span>
        </div>
      })}
    </div>
  </>
}

type Pane='queue'|'standings'|'skips'|'lists'|'mix'
function Queue({room,busy,action,view,open}:Props&{view:Pane;open:(p:Pane)=>void}){
  const {queue,nomination}=room
  const skip=view==='skips'
  const control=admin(room)&&!skip
  const [query,search]=useState('')
  const field=useRef<HTMLInputElement>(null)
  const results=useRef<HTMLDivElement>(null)
  const lineup=useRef<HTMLDivElement>(null)
  const target=useRef<{games:Game[];row:number;button?:'up'|'down'|'remove'}|null>(null)
  const ids=searchGames(query)
  const count=connected(room)
  const full=queue.length>=MAX
  const votes=(id:Game)=>room.suggestions.find(s=>s.game===id)?.votes??0
  function filter(value:string){
    search(value)
    if(results.current)results.current.scrollTop=0
  }
  // Keep the changed row in sight without moving the search results.
  // Reordering by keyboard should follow the game, not its former slot.
  useLayoutEffect(()=>{
    // The acknowledgement can arrive just before the new room state.
    if(busy||!target.current||target.current.games.join()!==queue.join())return
    const {row,button}=target.current
    target.current=null
    const item=lineup.current?.children[Math.min(row,queue.length-1)]
    item?.scrollIntoView({block:'nearest'})
    if(button){
      const next=item?.querySelector<HTMLButtonElement>('[data-move="'+button+'"]:enabled')??
        item?.querySelector<HTMLButtonElement>('button:enabled')
      if(next)next.focus({preventScroll:true})
      else field.current?.focus()
    }else if(full&&item instanceof HTMLElement)item.focus({preventScroll:true})
  },[queue,busy,full])
  // A new suggestion can move to the top when votes reorder the results.
  useLayoutEffect(()=>{
    const active=document.activeElement
    if(active&&results.current?.contains(active))active.scrollIntoView({block:'nearest'})
  },[room.suggestions])
  function update(games:Game[],row:number,button?:'up'|'down'|'remove'){
    target.current={games,row,button}
    action({type:'queue',games})
  }
  function swap(i:number,j:number){
    const updated=[...queue]
    updated[i]=queue[j]; updated[j]=queue[i]
    update(updated,j,j<i?'up':'down')
  }
  // Games this group can play now come first, unless someone searched by name.
  const later=(id:Game)=>Number(!query&&count>0&&games[id].min>count)
  const options=skip?ids:ids.slice().sort((a,b)=>later(a)-later(b)||votes(b)-votes(a))
  return <div className="night-queue">
    <section className="queue-overview">
    {skip?<div className="skip-intro">
      <p>Tap games to exclude them from Quick mix. The host can still pick them, but won’t see who skipped.</p>
      <div><b>{room.skipped?.length??0} skipped</b><button className="text-button" disabled={busy||!room.skipped?.length}
        onClick={()=>action({type:'skipTonight',game:null})}>Clear all</button></div>
    </div>:<>
    <div className="queue-title">
      <h3>Up next <span>{queue.length}/{MAX}{queue.length?' · '+durationText(lengthOf(queue,count),'~'):''}</span></h3>
      {control&&!full&&queue.length>0&&<button className="text-button" disabled={busy} onClick={()=>open('mix')}><Shuffle/>Quick mix</button>}
    </div>
    {queue.length?<div ref={lineup} className="queue-list" aria-live="polite">
      {queue.map((id,i)=><div key={i} tabIndex={-1}>
        <strong className="order">{i+1}</strong>
        <GameArt id={id} size="thumb"/><b>{games[id].title}
          {control&&room.excluded?.includes(id)&&<small className="queue-skip">Skipped tonight</small>}
        </b>
        {control&&<>
          <button className="icon" data-move="up" aria-label={'Move '+games[id].title+' up'} disabled={busy||i===0} onClick={()=>swap(i,i-1)}><ArrowUp/></button>
          <button className="icon" data-move="down" aria-label={'Move '+games[id].title+' down'} disabled={busy||i===queue.length-1} onClick={()=>swap(i,i+1)}><ArrowDown/></button>
          <button className="icon" data-move="remove" aria-label={'Remove '+games[id].title} disabled={busy} onClick={()=>update(queue.filter((_,index)=>index!==i),i,'remove')}><X/></button>
        </>}
      </div>)}
    </div>:control?<div className="queue-blank">
      <p>Pick up to six games, or let Quick mix plan the night.</p>
      <button className="secondary" disabled={busy} onClick={()=>open('mix')}><Shuffle/>Quick mix</button>
    </div>:<p>The host hasn’t added any games yet.</p>}
    <div className="lineup-actions">
      {control&&<button className="secondary small" onClick={()=>open('lists')}><Bookmark/>Saved lineups</button>}
      {room.me!=='host'&&<button className="secondary small" onClick={()=>open('skips')}><MinusCircle/>Skip tonight{room.skipped?.length?' · '+room.skipped.length:''}</button>}
    </div>
    </>}
    {control&&full&&<p className="full" role="status">Remove a game to add another.</p>}
    </section>
    {!(control&&full)&&<section className="game-finder">
      {!skip&&<h3>{control?'Add games':'Make a suggestion'}</h3>}
      {!control&&!skip&&<p role="status">{nomination?'You suggested '+games[nomination].title+'. Tap again to undo.':'Tap a game to suggest it to the host.'}</p>}
      <div className="night-search">
        <Search/><input ref={field} placeholder="Find a game" aria-label="Find a game" type="search" value={query} onChange={e=>filter(e.target.value)}/>
        {query&&<button type="button" className="icon" aria-label="Clear search" onClick={()=>{filter('');field.current?.focus()}}><X/></button>}
      </div>
      <div ref={results} className="night-list">{options.map(id=>{
        const g=games[id]
        const passed=room.skipped?.includes(id)
        const suggested=skip?!!passed:nomination===id
        const excluded=control?room.excluded?.includes(id):passed
        const short=count>0&&g.min>count
        const label=skip?(passed?'Allow ':'Skip '):control?'Add ':suggested?'Withdraw suggestion for ':'Suggest '
        return <button key={id} aria-disabled={busy} className={suggested?'chosen-game':''}
          aria-label={label+g.title} aria-pressed={!control?suggested:undefined}
          onClick={()=>{
            if(busy)return
            if(skip)action({type:'skipTonight',game:id})
            else if(control)update([...queue,id],queue.length)
            else action({type:'nominate',game:suggested?null:id})
          }}>
          <GameArt id={id} size="thumb"/>
          <div><b>{g.title}</b><span className={short||excluded?'short':''}>{excluded?'Skipped tonight':(short?'Needs '+g.min+' players · ':g.min+'–12 players · ')+durationText(minutes(id,count))}</span></div>
          {!skip&&votes(id)>0&&<span className="suggestions"><Heart/>{votes(id)}</span>}
          {control?<Plus/>:suggested?<Check/>:skip?<MinusCircle/>:<Heart/>}
        </button>
      })}
        {!options.length&&<p role="status">No games found. Try a shorter search.</p>}
      </div>
    </section>}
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
    <button className="secondary small open-night" aria-label={control?'Game queue':'Suggest a game'}
      onClick={()=>setPanel('queue')}>
      {control?<ListPlus/>:selected?<Check/>:<Heart/>}
      <span>{control?'Queue':selected?'Your suggestion':'Suggest a game'}</span>
      {number>0&&control?<b>{number}</b>:requests>0&&control?<b className="asked" aria-label={requests+(requests===1?' suggestion':' suggestions')} role="img"><Heart/>{requests}</b>:null}
    </button>
    {(panel==='mix'||panel==='lists')?<Modal key={panel} className="night" close={back}>
      <Lineups {...props} kind={panel} back={back}/>
    </Modal>:panel==='skips'?<Modal key={panel} className="night planner" close={back} pinned tools={done(back)}>
      <ModalTitle>Skip tonight</ModalTitle>
      <Queue {...props} view={panel} open={setPanel}/>
    </Modal>:panel&&<Modal className={'night planner'+(panel==='standings'?' recap-night':'')} close={close} pinned tools={<>
      {(room.night.played>0||room.group)&&<div className="night-tabs">
        <button aria-pressed={panel==='queue'} onClick={back}><ListMusic/>Queue</button>
        <button aria-pressed={panel==='standings'} onClick={()=>setPanel('standings')}><Trophy/>Standings</button>
      </div>}
      {done(close)}
    </>}>
      <ModalTitle>Game night</ModalTitle>
      {panel==='queue'?<Queue {...props} view={panel} open={setPanel}/>:<Standings room={room} close={close}/>}
    </Modal>}
  </>
}

// Three varied picks for the next game. Requests from players come first, even
// when they arrive while the results are up.
function NextPicks({room,action,busy}:Props){
  const [mix]=useState(()=>mixQueue(room,90))
  const count=connected(room)
  const asked=room.suggestions.map(s=>s.game).filter(id=>id!==room.game&&!room.excluded?.includes(id)&&games[id].min<=count)
  const picks=[...new Set([...asked,...mix])].slice(0,3)
  if(!picks.length)return null
  return <div className="next-picks" role="group" aria-label="Play next">
    <h2>Play next</h2>
    <div>{picks.map(id=>{
      const votes=room.suggestions.find(s=>s.game===id)?.votes??0
      return <button key={id} disabled={busy} onClick={()=>action({type:'nextGame',game:id})}>
        <GameArt id={id} size="thumb"/><span><b>{games[id].title}</b>
          {votes>0?<small className="wanted"><Heart/>{votes} {votes===1?'vote':'votes'}</small>:<small>{durationText(minutes(id,count))}</small>}
        </span>
      </button>
    })}</div>
  </div>
}

export function NightSummary(props:Props){
  const {room,action,busy}=props
  const control=admin(room)
  const next=room.queue[0]
  const [show,setShow]=useState(false)
  return <section className="night-summary">
    {next&&<button className="up-next" disabled={busy||!control} onClick={()=>action({type:'nextGame',begin:true})}>
      <GameArt id={next} size="thumb"/><span>Up next<b>{games[next].title}</b>
        {control&&room.excluded?.includes(next)&&<small className="queue-skip">Skipped tonight</small>}
      </span>
      {control&&<ArrowRight/>}
    </button>}
    {!next&&control&&!room.sharedPhone&&<NextPicks {...props}/>}
    <div>
      <NightButton {...props}/>
      {(room.night.played>1||room.group)&&<button className="text-button" onClick={()=>setShow(true)}><Trophy/>Standings<ChevronRight/></button>}
      {room.canSaveGroup&&<button className="text-button save-night" onClick={()=>saver.set(true)}><Users/>Save this group</button>}
    </div>
    {show&&<Modal className="night" close={()=>setShow(false)} pinned>
      <ModalTitle>{room.group?.name??'Tonight’s standings'}</ModalTitle>
      <Standings room={room} close={()=>setShow(false)}/>
    </Modal>}
  </section>
}
