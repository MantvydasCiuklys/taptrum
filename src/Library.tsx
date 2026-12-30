import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {createPortal} from 'react-dom'
import { ArrowRight, ArrowUp, ArrowDownUp, Bookmark, LayoutGrid, List, Search, SearchX, Shuffle, EyeOff, Eye, SlidersHorizontal, X, Sparkles, Plus, UserRoundPlus,ShieldCheck } from 'lucide-react'
import {Picker} from './Picker'
import {GameTile,PreviewDetails} from './GameTile'
import GameFinder from './GameFinder'
import NewGames from './NewGames'
import LibraryNav from './LibraryNav'
import {discover,defaultOrder,ordered,inCollection,personalList} from './catalog'
import {Modal,ModalTitle} from './Dialog'
import FilterGames,{ActiveFilters,PlayerCount} from './FilterGames'
import {apartAdvice,hiddenGames,blank,fits,type Options} from './filters'
import {HowTo} from './Home'
import {discoveryResults,parseDiscovery,spellingSuggestion,type LaunchOptions} from './discovery'
import {returnView,useLibraryReturn} from './libraryReturn'
import {suggestNext} from './suggest'
import {linkedGame,syncPreview} from './previewLinks'
import SharePreview from './SharePreview'
import {TakeQuizHistory,ImportQuizHistory} from './QuizTransfer'
import {LineupArrival} from './LineupSharing'
import { games,gameIds } from './games'
import {isFamilyGame} from '../shared/family.mjs'
import { restore, store } from './preferences'
import type { Game } from './protocol'

const Rehearsal=lazy(()=>import('./practice/Rehearsal'))
let savedFamily=false
type LibraryProps={
  busy:boolean
  choose:(id:Game,options?:LaunchOptions)=>void
  openLobby?:(options:LaunchOptions)=>void
  family?:boolean
  picking?:boolean
  searchSlot?:HTMLDivElement|null
  tvPending?:boolean
  current?:Game
  joined?:number
  cancel?:()=>void
}

function BackToTop(){
  const [visible,show]=useState(false)
  useEffect(()=>{
    let previous=window.scrollY
    const track=()=>{
      const y=window.scrollY
      const end=document.documentElement.scrollHeight-window.innerHeight
      if(y<window.innerHeight)show(false)
      else if(y>=end-12||previous-y>38)show(true)
      else if(y-previous>12)show(false)
      else return
      previous=y
    }
    track()
    window.addEventListener('scroll',track,{passive:true})
    return ()=>window.removeEventListener('scroll',track)
  },[])
  if(!visible)return null
  return <button className="return-to-top" onClick={()=>{
    document.querySelector<HTMLElement>('.library h1')?.focus({preventScroll:true})
    window.scrollTo({top:0,behavior:window.scrollY>innerHeight*2||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }}><ArrowUp/>Back to top</button>
}

type LibraryChange={message:string;key:'hidden'|'saved';previous:Game[]}
function UndoChange({change,finish}:{change:LibraryChange;finish:(undo:boolean)=>void}){
  const [paused,pause]=useState(false)
  useEffect(()=>{
    if(paused)return
    const timer=window.setTimeout(()=>finish(false),8000)
    return ()=>window.clearTimeout(timer)
  },[change,paused])
  return <div className="toast library-notice"
    onPointerEnter={()=>pause(true)} onPointerLeave={()=>pause(false)}
    onFocus={()=>pause(true)} onBlur={()=>pause(false)}>
    <span role="status">{change.message}</span>
    <button onClick={()=>finish(true)}>Undo</button>
    <button className="icon" aria-label="Dismiss" onClick={()=>finish(false)}><X/></button>
  </div>
}

export default function Library({busy,choose,openLobby,current,joined=0,cancel,searchSlot,tvPending,family:lockedFamily,picking}:LibraryProps){
  const changing=!!current||!!picking
  const [familyMode,setFamily]=useState(()=>restore<boolean>('family',savedFamily)===true)
  const family=changing?!!lockedFamily:familyMode
  const [wide,setWide]=useState(()=>matchMedia('(min-width: 960px)').matches)
  useEffect(()=>{
    const media=matchMedia('(min-width: 960px)')
    const update=()=>setWide(media.matches)
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[])
  const [linked]=useState(()=>changing?undefined:linkedGame())
  const [blocked,setBlocked]=useState(!!linked&&family&&!isFamilyGame(linked))
  const [looking,setLooking] = useState<Game|undefined>(blocked?undefined:linked)
  useEffect(()=>{if(!changing)syncPreview(looking)},[changing,looking])
  const [trying,rehearse]=useState(false)
  // The details dialog is remounted when practice closes.
  const tryButton=useRef<HTMLButtonElement>(null)
  const wasTrying=useRef(false)
  useLayoutEffect(()=>{
    if(wasTrying.current&&!trying)tryButton.current?.focus({preventScroll:true})
    wasTrying.current=trying
  },[trying])
  const [initial]=useState(()=>changing||linked?undefined:returnView())
  const [query, setQuery] = useState(initial?.query??'')
  const [tag, setTag] = useState(family&&initial?.tag==='Custom packs'?'Discover':initial?.tag??'Discover')
  const [sort,setSort]=useState(initial?.sort??'')
  const [preferences,saveFilters] = useState<Options>(initial?.preferences??{...blank,size:joined===1&&picking&&!current?0:joined})
  const remember=useLibraryReturn(!changing,initial,{query,tag,sort,preferences},busy)
  const [finding,find]=useState(false)
  const [finderSize,setFinderSize]=useState(0)
  const [tuning,tune] = useState(false)
  const [hidden,setHidden] = useState<Game[]>(hiddenGames)
  const [change,setChange]=useState<LibraryChange>()
  const parsed=parseDiscovery(query)
  const tooMany=parsed.size>12
  const options={
    size:tooMany?0:parsed.size||preferences.size,
    maxMinutes:parsed.maxMinutes||preferences.maxMinutes,
    needs:[...new Set([...parsed.needs,...preferences.needs])],
  }
  function filter(next:Options){
    // An explicit change in the controls takes over from a typed preference.
    if(parsed.size||parsed.maxMinutes||parsed.needs.length)setQuery(parsed.text)
    saveFilters(next)
  }
  const size=options.size
  const extras=options.needs.length+Number(options.maxMinutes>0)
  const [saved, setSaved] = useState(()=>personalList('saved'))
  const [compact,setCompact]=useState(()=>restore('compact',false))
  const [recents]=useState(()=>personalList('recents'))
  const search = useRef<HTMLInputElement>(null)
  useEffect(()=>{
    function shortcut(e:KeyboardEvent){
      if(e.key==='/' && !document.querySelector('dialog[open]') && !(e.target as HTMLElement)?.closest('input,textarea,[contenteditable]') && !e.ctrlKey && !e.metaKey && !e.altKey){
        e.preventDefault()
        window.scrollTo(0,0)
        search.current?.focus()
      }
    }
    window.addEventListener('keydown',shortcut)
    return ()=>window.removeEventListener('keydown',shortcut)
  },[])
  const apart=options.needs.includes('apart')
  const {ids:matches,settings}=discoveryResults(parsed.text,family)
  const preset=(id:Game)=>finding?undefined:settings[id]
  function launch(id:Game,playHere=false){
    remember()
    choose(id,{...preset(id),family,playHere})
  }
  function startLobby(playHere:boolean){
    remember()
    openLobby?.({family,playHere})
  }
  const eligible=tooMany?[]:matches.filter(id=>fits(id,options))
  const belongs=(category:string,id:Game)=>!(family&&category==='Custom packs')&&inCollection(category,id,saved,recents,hidden)
  const count=(category:string)=>eligible.filter(id=>belongs(category,id)).length
  const choices=matches.filter(id=>belongs(tag,id))
  const library=eligible.filter(id=>belongs(tag,id))
  if(apart&&!parsed.text&&tag==='Discover'&&!sort){
    const first=new Set<Game>(['draw','mood','quiz','imposter'])
    library.sort((a,b)=>Number(first.has(b))-Number(first.has(a)))
  }
  const suggestions=library.filter(id=>id!==current)
  const searching=!!query.trim()
  const grouped=tag==='Discover'&&!searching&&!extras
  const standard=defaultOrder(tag,parsed.text)
  const order=sort||standard
  const viewTitle=tag==='Discover'?'All games':tag
  const groups=grouped?discover(library,recents,current):[
    {title:searching?'Search results':viewTitle,ids:ordered(library,order,size,saved,recents)},
  ]
  function navigate(name:string){
    setTag(name)
    setSort('')
    window.scrollTo(0,0)
  }
  function shuffle(){
    setLooking(suggestNext(suggestions,recents,looking))
    document.querySelector('.game-details')?.scrollTo(0,0)
  }
  function toggleSaved(id:Game){
    const removing=saved.includes(id)
    const value=removing?saved.filter(g=>g!==id):[...saved,id]
    setChange(removing&&tag==='Saved'?{
      message:games[id].title+' removed from Saved',
      key:'saved',previous:saved,
    }:undefined)
    setSaved(value)
    store('saved',value)
  }
  function toggleHidden(id:Game){
    const restoring=hidden.includes(id)
    const list=restoring?hidden.filter(game=>game!==id):[...hidden,id]
    setChange({
      message:games[id].title+(restoring?' restored':' hidden on this device'),
      key:'hidden',previous:hidden,
    })
    setHidden(list)
    store('hidden',list)
    setLooking(undefined)
    if(!list.length&&tag==='Hidden')navigate('Discover')
  }
  function finishChange(undo:boolean){
    if(change&&undo){
      store(change.key,change.previous)
      if(change.key==='saved')setSaved(change.previous)
      else{
        setHidden(change.previous)
        if(!change.previous.length&&tag==='Hidden')navigate('Discover')
      }
    }
    setChange(undefined)
  }
  function clear(next='Discover'){
    navigate(next)
    filter(blank)
    setQuery('')
    tune(false)
  }
  const field=<div className="search-field catalog-search">
    <Search/>
    <input ref={search} type="search" autoComplete="off" enterKeyHint="search" placeholder="Search games"
      aria-label="Search games" value={query} onChange={event=>{
        setQuery(event.target.value)
        setSort('')
        window.scrollTo(0,0)
      }}
      onFocus={e=>{e.target.placeholder='Try “hard NBA trivia”'}}
      onBlur={e=>{e.target.placeholder='Search games'}}
      onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing)e.currentTarget.blur()}}/>
    {query?<button aria-label="Clear search" onClick={()=>{setQuery('');setSort('');search.current?.focus()}}><X/></button>:<kbd>/</kbd>}
  </div>
  const random=<button className="surprise" aria-label="Suggest a game" title="Surprise me"
    disabled={!suggestions.length||tag==='Hidden'} onClick={shuffle}><Shuffle/><span>Surprise me</span></button>
  const hasScope=tag!=='Discover'&&tag!=='All games'
  const unscopedCount=hasScope?count('All games'):0
  const correction=searching&&!tooMany&&!matches.length?spellingSuggestion(query,family):undefined
  const navigation=<LibraryNav tag={tag} select={navigate} count={count} hasPlayed={!!recents.length} hasHidden={!!hidden.length} family={family}/>
  return <main className="library shell">
    {wide&&navigation}
    <div className={'catalog'+(searchSlot&&wide?' header-search':'')+(changing?' changing':'')}>
      <div className="catalog-intro">
        <div>
          <h1 tabIndex={-1}>{current?'Change game':'Pick a game'}</h1>
          <p role="status" className={tvPending?'cast-ready':undefined}>{changing?'Keep the room and everyone in it.':
            tvPending?'Host a game to connect your TV.':openLobby?'Invite friends by QR before choosing a game.':'Host here. Friends scan a QR code to join.'}</p>
        </div>
        {changing?<button className="cancel-library secondary" onClick={cancel}><X/>Cancel</button>:openLobby&&
          <section className="instant-room" aria-label="Start a room">
            <button className="primary" disabled={busy} onClick={()=>startLobby(false)} title="Host a room without taking a seat"><Plus/>Create room</button>
            <button className="secondary" disabled={busy} onClick={()=>startLobby(true)} aria-label="Host & play" title="Host & play on this device"><UserRoundPlus/><span>Host &amp; play</span></button>
          </section>}
      </div>
      <div className="catalog-controls">
        {searchSlot&&wide?createPortal(field,searchSlot):field}
        <button className="find-game" aria-haspopup="dialog" onClick={()=>find(true)}><Sparkles/>Pick for us</button>
        <PlayerCount size={size} change={n=>filter({...options,size:n})}/>
        <button className="tune-mode" aria-label="Filter games" aria-haspopup="dialog" title="Filter games"
          onClick={()=>tune(true)}><SlidersHorizontal/><span>Filters</span>{extras>0&&<b>{extras}</b>}</button>
        {random}
        {changing?family&&<span className="family-lock"><ShieldCheck/>Family mode</span>:
          <button role="switch" aria-checked={family} className="family-mode" title="Use family-friendly games and topics"
            onClick={()=>{
              savedFamily=!family
              setFamily(savedFamily)
              store('family',savedFamily)
              if(savedFamily&&tag==='Custom packs')navigate('Discover')
            }}>
            Family mode<i/>
          </button>}
      </div>
      {family&&<p role="status" className="family-note">Family games and topics only. Player messages aren’t filtered.</p>}
      {!wide&&navigation}
      <ActiveFilters value={options} change={filter} count={library.length}/>
      {tag==='Hidden'&&<div className="excluded-note"><span>Hidden on this device. Preview a game to restore it.</span>
        <button onClick={()=>{setChange(undefined);setHidden([]);store('hidden',[]);clear()}}>Restore all</button>
      </div>}
      {library.length===0?
        <section className="no-results">
          {tag==='Saved' && !saved.length?<Bookmark/>:<SearchX/>}
          <h2>{tooMany?'Up to 12 players per room':tag==='Saved'&&!saved.length?'No saved games yet':'No matching games'}</h2>
          <p>{tooMany?'Split into teams and share one phone per team.':tag==='Saved'&&!saved.length?'Tap the bookmark on a game to keep it here.':'Try another search, group size or filter.'}</p>
          {correction&&<button className="search-correction" onClick={()=>{setQuery(correction);navigate('Discover')}}>
            <Search/>Search “{correction}”
          </button>}
          {unscopedCount>0&&(searching||extras>0||size>0)?
            <button className="secondary" onClick={()=>navigate('All games')}>Show {unscopedCount} {unscopedCount===1?'match':'matches'} in all games</button>:
            <button className="secondary" onClick={()=>clear()}>Browse games</button>}
          {hidden.length>0&&tag!=='Hidden'&&<button className="view-excluded" onClick={()=>clear('Hidden')}><EyeOff/>View hidden games ({hidden.length})</button>}
        </section>:
        groups.map(({title,ids},index)=>{
          const featured=grouped&&index===0&&ids.length===4
          const tiles=ids.map((id,i)=><GameTile key={id} id={id} players={size} saved={saved.includes(id)} priority={index===0&&i<6}
            busy={busy} changing={changing} settings={preset(id)} choose={()=>launch(id)} preview={()=>setLooking(id)} save={()=>toggleSaved(id)}/>)
          if(!compact&&grouped&&index>0&&title==='Just added'&&ids.length>2)return (
            <NewGames key={title} count={ids.length} all={()=>navigate('New games')}>{tiles}</NewGames>
          )
          const cards=featured||!grouped?'posters':'rows'
          return <section className="shelf" key={title} aria-labelledby={'shelf-'+index}>
            <div className="shelf-heading">
              <h2 id={'shelf-'+index}>{title}{!featured&&!extras&&<span aria-live="polite">{ids.length}</span>}</h2>
              {!index&&<div className="catalog-options">
                {!grouped&&<Picker label="Sort games" icon={<ArrowDownUp/>} className="catalog-sort" value={order}
                  onChange={name=>{setSort(name===standard?'':name);window.scrollTo(0,0)}}
                  options={[...new Set([standard,'A–Z','Shortest first','Fewest players'])].map(value=>({value,label:value}))}/>}
                <div className="catalog-view" role="group" aria-label="View games">
                  <button aria-pressed={!compact} aria-label="Show large covers" title="Show large covers"
                    onClick={()=>{setCompact(false);store('compact',false)}}><LayoutGrid/></button>
                  <button aria-pressed={compact} aria-label="Show compact list" title="Show compact list"
                    onClick={()=>{setCompact(true);store('compact',true)}}><List/></button>
                </div>
              </div>}
            </div>
            <div className={'deck '+(compact?'compact':cards)}>{tiles}</div>
          </section>
        })}
      {change&&!looking&&!tuning&&!finding?<UndoChange change={change} finish={finishChange}/>:<BackToTop/>}
    </div>
    {blocked&&<Modal close={()=>setBlocked(false)}>
      <ModalTitle>Family mode is on</ModalTitle>
      <p>This game isn’t in the family collection on this device.</p>
      <div className="dialog-actions"><button className="primary" onClick={()=>setBlocked(false)}>Browse family games</button></div>
    </Modal>}
    {!changing&&!looking&&!blocked&&<ImportQuizHistory preview={()=>setLooking('quiz')}/>}
    {!changing&&!looking&&!blocked&&<LineupArrival family={family} busy={busy} launch={(id,options)=>{
      remember()
      choose(id,options)
    }}/>}
    {finding&&<GameFinder current={current} initial={options} played={recents} family={family}
      choices={gameIds.filter(id=>!hidden.includes(id)&&(!family||isFamilyGame(id)))}
      close={()=>find(false)} preview={(id,n)=>{setFinderSize(n);setLooking(id)}}/>}
    {tuning&&<FilterGames value={options} choices={choices} hidden={hidden.length} category={viewTitle} search={parsed.text}
      seeHidden={()=>clear('Hidden')} apply={value=>{filter(value);tune(false)}} close={()=>tune(false)}/>}
    {looking&&trying?<Modal key="practice" close={()=>rehearse(false)} className="practice-modal">
      <Suspense fallback={<ModalTitle>Opening practice…</ModalTitle>}>
        <Rehearsal game={looking} current={changing} launch={()=>launch(looking)} busy={busy} close={()=>rehearse(false)}/>
      </Suspense>
    </Modal>:looking&&<Modal key="rules" pinned close={()=>setLooking(undefined)} className="game-details" tools={
      <>{!finding&&suggestions.some(id=>id!==looking)&&tag!=='Hidden'&&<button className="icon" aria-label="Suggest another game" title="Suggest another game"
          onClick={shuffle}><Shuffle/></button>}
      <button className="icon save-preview" title={saved.includes(looking)?'Remove from saved':'Save game'}
        aria-label={'Save '+games[looking].title} aria-pressed={saved.includes(looking)} onClick={()=>toggleSaved(looking)}>
        <Bookmark fill={saved.includes(looking)?'currentColor':'none'}/>
      </button></>
    }>
      <HowTo game={looking} players={finding?finderSize:size}>
        <PreviewDetails id={looking} settings={preset(looking)}/>
      </HowTo>
      {apart&&apartAdvice(looking)&&<p className="variant-hint"><b>Play apart</b> · {apartAdvice(looking)}</p>}
      {(looking==='quiz'||looking==='vault')&&<TakeQuizHistory/>}
      <div className="preview-options">
        <button className="exclude-game" onClick={()=>toggleHidden(looking)}
          aria-label={hidden.includes(looking)?'Restore to library':'Hide on this device'}>
          {hidden.includes(looking)?<><Eye/>Restore game</>:<><EyeOff/>Hide game</>}
        </button>
        <SharePreview key={looking} id={looking}/>
      </div>
      <div className="launch-from-preview">
        <button ref={tryButton} className="secondary try-round" onClick={()=>rehearse(true)}>Try a round</button>
        {!changing&&<button className="secondary join-host" disabled={busy} onClick={()=>launch(looking,true)}>Host &amp; play</button>}
        <button className="primary" disabled={busy} onClick={()=>launch(looking)}>{changing?'Choose game':'Host game'}<ArrowRight/></button>
      </div>
    </Modal>}
  </main>
}
