import {useLayoutEffect,useRef,useState} from 'react'
import {Bookmark,MinusCircle,ArrowDown,ArrowUp,Check,Heart,Plus,Search,Shuffle,X} from 'lucide-react'
import {roomAllows} from '../shared/family.mjs'
import {GameArt} from './GameArt'
import {games} from './games'
import {searchGames} from './discovery'
import {ShareLineup} from './LineupSharing'
import {MAX,connected,lengthOf,minutes,durationText} from './lineups'
import type {Game} from './protocol'
import type {Props} from './players'

export type Pane='queue'|'standings'|'teams'|'skips'|'lists'|'mix'
export default function Queue({room,busy,action,view,open}:Props&{view:Pane;open:(p:Pane)=>void}){
  const {queue,nomination}=room
  const skip=view==='skips'
  const control=(room.me==='host'||room.me===room.remote||room.hosting)&&!skip
  const [query,search]=useState('')
  const field=useRef<HTMLInputElement>(null)
  const results=useRef<HTMLDivElement>(null)
  const lineup=useRef<HTMLDivElement>(null)
  const target=useRef<{games:Game[];row:number;button?:'up'|'down'|'remove'}|null>(null)
  const ids=searchGames(query).filter(id=>roomAllows(room,id))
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
      {control&&<ShareLineup room={room} ids={queue} includeOption/>}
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
