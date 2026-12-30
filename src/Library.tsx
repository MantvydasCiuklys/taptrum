import { Fragment, lazy, Suspense, startTransition, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {createPortal} from 'react-dom'
import { ArrowRight, ArrowUp, ArrowDownUp, Bookmark, Layers, LayoutGrid, List, Search, SearchX, Shuffle, EyeOff, Eye, SlidersHorizontal, X, Snowflake, Sparkles, Plus, UserRoundPlus,ShieldCheck,Play } from 'lucide-react'
import {Picker} from './Picker'
import {reduceMotion} from './device'
import {GameTile,PreviewDetails} from './GameTile'
import {bestWith} from './gameProfiles'
import GameFinder from './GameFinder'
import NewGames from './NewGames'
import {PocketLink,pocketSearch,SaveApp} from './PocketAccess'
import {nights,searchNights} from './nightIdeas'
import {customGames} from '../shared/custom.mjs'
import LibraryNav from './LibraryNav'
import {discover,defaultOrder,ordered,inCollection,personalList} from './catalog'
import {Modal,ModalTitle} from './Dialog'
import FilterGames,{ActiveFilters,PlayerCount} from './FilterGames'
import {apartAdvice,hiddenGames,blank,fits,recoverFilter,type Options} from './filters'
import HowTo from './HowTo'
import {asksForFamily,discoveryResults,foundAsTyped,parseDiscovery,spellingSuggestion,withoutPhones,type LaunchOptions} from './discovery'
import {returnView,useLibraryReturn} from './libraryReturn'
import {suggestNext} from './suggest'
import {GroupStrip} from './GroupStrip'
import {holidayGames,holidayTopic,inHolidaySeason} from './season'
import {syncPreview} from './previewLinks'
import {linkedPreview,previewSetup} from './previewSetup'
import SharePreview from './SharePreview'
import {TakeQuizHistory,ImportQuizHistory} from './QuizTransfer'
import {LineupArrival,useSavedLineups} from './LineupSharing'
import SavedOrders from './SavedOrders'
import {visibleOrders} from './lineups'
import { games,gameIds } from './games'
import {isFamilyGame,isFamilyTopic} from '../shared/family.mjs'
import { familyRooms, rememberFamily, restore, store } from './preferences'
import type { Game } from './protocol'

const Rehearsal=lazy(()=>import('./practice/Rehearsal'))
const MyPacks=lazy(()=>import('./MyPacks'))
const NightIdeas=lazy(()=>import('./NightIdeas'))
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
  wanted?:Game[]
  skipPicks?:Game[]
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
    document.querySelector<HTMLElement>('.library .searching-games input,.library .catalog:not(.searching-games) h1')?.focus({preventScroll:true})
    window.scrollTo({top:0,behavior:window.scrollY>innerHeight*2||reduceMotion()?'instant':'smooth'})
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

export default function Library({busy,choose,openLobby,current,joined=0,wanted=[],skipPicks=[],cancel,searchSlot,tvPending,family:lockedFamily,picking}:LibraryProps){
  const changing=!!current||!!picking
  const [familyMode,setFamily]=useState(familyRooms)
  const [incoming,receive]=useState(()=>changing?undefined:linkedPreview(familyMode))
  const family=changing?!!lockedFamily:familyMode||!!incoming?.family
  const [wide,setWide]=useState(()=>matchMedia('(min-width: 960px)').matches)
  useEffect(()=>{
    const media=matchMedia('(min-width: 960px)')
    const update=()=>setWide(media.matches)
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[])
  const blocked=!!incoming?.issue
  const [looking,setLooking]=useState<Game|undefined>(blocked?undefined:incoming?.id)
  const setup=looking&&incoming?.id===looking?previewSetup(looking,!!incoming.family,incoming.preset):''
  useLayoutEffect(()=>{
    if(changing||blocked)return
    syncPreview(looking,setup)
    if(!looking)return
    // Back can close a share sheet or practice round after a shuffle.
    // Once the dialogs settle, keep the address of the remaining preview.
    let timer:number
    const refresh=()=>{
      clearTimeout(timer)
      timer=window.setTimeout(()=>{
        if(history.state?.dialog)syncPreview(looking,setup)
      })
    }
    window.addEventListener('popstate',refresh)
    return ()=>{window.removeEventListener('popstate',refresh);clearTimeout(timer)}
  },[changing,blocked,looking,setup])
  function dismissPreview(){
    setLooking(undefined)
    receive(undefined)
  }
  const [trying,rehearse]=useState(false)
  const [preparing,prepare]=useState<Game|'choose'>()
  // The details dialog is remounted when practice closes.
  const tryButton=useRef<HTMLButtonElement>(null)
  const wasTrying=useRef(false)
  useLayoutEffect(()=>{
    if(wasTrying.current&&!trying)tryButton.current?.focus({preventScroll:true})
    wasTrying.current=trying
  },[trying])
  const [initial]=useState(()=>changing||incoming?undefined:returnView())
  // Give the first two shelves and their controls a paint before mounting
  // the rest of Discover. A returning host needs all the rows immediately
  // so we can restore both the page and each shelf's scroll position.
  const [allShelves,fillShelves]=useState(!!initial)
  useEffect(()=>{
    if(allShelves)return
    const id=requestAnimationFrame(()=>startTransition(()=>fillShelves(true)))
    return ()=>cancelAnimationFrame(id)
  },[allShelves])
  const [query, setQuery] = useState(initial?.query??'')
  const [editing,edit]=useState(initial?.editing===true)
  const searchingGames=!wide&&editing
  const [tag, setTag] = useState(family&&initial?.tag==='Custom packs'?'Discover':initial?.tag??'Discover')
  const [sort,setSort]=useState(initial?.sort??'')
  const [preferences,saveFilters] = useState<Options>(initial?.preferences??blank)
  const remember=useLibraryReturn(!changing,initial,{query,tag,sort,preferences,editing:searchingGames},busy)
  const [finding,find]=useState(false)
  const [exploring,explore]=useState(false)
  const [found,foundGame]=useState<{size:number;joined:number;options?:LaunchOptions}>()
  // A headcount change resets the picks. While a preview is open, defer
  // remounting its parent dialog so the preview remains on top.
  const finderCount=finding&&looking&&found?found.joined:joined
  const previewGroup=finding&&found?.joined===joined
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
  const lists=useSavedLineups(!changing)
  const [compact,setCompact]=useState(()=>restore('compact',false))
  const [recents]=useState(()=>personalList('recents'))
  const allowed=(id:Game)=>!family||isFamilyGame(id)
  const visibleHidden=hidden.filter(allowed)
  const search = useRef<HTMLInputElement>(null)
  function focusGames(){
    const first=document.querySelector<HTMLElement>('.library .open-order,.library .game-card .cover,.library .no-results button,.library .pocket-link,.library .ideas-entry')
    first?.focus()
  }
  function finishSearch(){
    edit(false)
    search.current?.blur()
    window.scrollTo(0,0)
  }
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
  // Escape goes back to the room, as it closes the dialogs. A menu, a dialog
  // or a typed search gets the key first.
  const leave=useRef(cancel)
  leave.current=cancel
  useEffect(()=>{
    if(!changing)return
    function escape(e:KeyboardEvent){
      if(e.key!=='Escape'||e.defaultPrevented||e.isComposing||document.querySelector('dialog[open]'))return
      if((e.target as HTMLElement).closest('input')?.value)return
      leave.current?.()
    }
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[changing])
  const apart=options.needs.includes('apart')
  const {ids:matches,settings}=discoveryResults(parsed.text,family)
  const holidayEligible=(id:Game)=>holidayGames.includes(id)&&(!family||isFamilyTopic(id,holidayTopic))
  const preset=(id:Game)=>tag===holidayTopic&&holidayEligible(id)?
    {...settings[id],randomCategory:undefined,topics:[holidayTopic]}:settings[id]
  const selectedPreset=(id:Game)=>incoming?.id===id?incoming.preset:finding?found?.options:preset(id)
  // More people can still join. Keep larger games available after the
  // immediately playable ones, unless the host explicitly sets a size.
  const short=(id:Game)=>!size&&joined?Math.max(0,games[id].min-joined):0
  const playableFirst=(ids:Game[])=>ids.slice().sort((a,b)=>Number(short(a)>0)-Number(short(b)>0))
  function launch(id:Game,playHere=false){
    remember()
    choose(id,{...selectedPreset(id),family,playHere})
  }
  function startLobby(playHere:boolean){
    remember()
    openLobby?.({family,playHere})
  }
  function startPlan(id:Game,options:LaunchOptions){
    remember()
    choose(id,options)
  }
  const eligible=tooMany?[]:matches.filter(id=>fits(id,options))
  const belongs=(category:string,id:Game)=>!(family&&category==='Custom packs')&&
    (category!==holidayTopic||holidayEligible(id))&&inCollection(category,id,saved,recents,hidden)
  const count=(category:string)=>eligible.filter(id=>belongs(category,id)).length
  const choices=matches.filter(id=>belongs(tag,id))
  const library=eligible.filter(id=>belongs(tag,id))
  if(apart&&!parsed.text&&tag==='Discover'&&!sort){
    const first=new Set<Game>(['draw','mood','quiz','imposter'])
    library.sort((a,b)=>Number(first.has(b))-Number(first.has(a)))
  }
  const available=library.filter(id=>id!==current&&!skipPicks.includes(id))
  const playable=available.filter(id=>!short(id))
  const suggestions=playable.length?playable:available
  const searching=!!query.trim()
  const browsingSaved=!changing&&tag==='Saved'
  // Private titles participate in search only inside Saved.
  const orders=changing||tooMany||searching&&!browsingSaved?[]:visibleOrders(lists,family,hidden,options,parsed.text)
  const orderChoices=browsingSaved?gameIds.filter(id=>allowed(id)&&!hidden.includes(id)&&fits(id,options)):[]
  const grouped=tag==='Discover'&&!searching&&!extras&&!searchingGames
  const occasions=grouped?nights:searching&&['Discover','All games'].includes(tag)?searchNights(parsed.text):undefined
  const ideas=changing||tvPending?[]:occasions?.filter(idea=>(!idea.pair||!size||size===2)&&
    idea.ids.every(id=>library.includes(id)))??[]
  const entry=!!ideas.length&&<button type="button" className="ideas-entry" aria-haspopup="dialog" onClick={()=>explore(true)}>
    <Layers/><span>{ideas.length===1?ideas[0].title:'Game night ideas'}</span>
    <small>{ideas.length===1?'3 games':ideas.length+' lineups'}</small><ArrowRight/>
  </button>
  const standard=defaultOrder(tag,parsed.text)
  const order=sort||standard
  const viewTitle=tag==='Discover'?'All games':tag
  const festive=grouped&&inHolidaySeason()&&library.some(holidayEligible)
  const holiday=festive&&<button className="season-shelf" onClick={()=>navigate(holidayTopic)}>
    <Snowflake/><span><b>Winter holiday party</b>{count(holidayTopic)} {count(holidayTopic)===1?'game':'games'} with Christmas and New Year cards</span><ArrowRight/>
  </button>
  const asked=grouped?[...new Set(wanted.filter(id=>id!==current&&library.includes(id)))]:[]
  const closest=searching&&library.length>0&&!foundAsTyped(parsed.text,library[0],family)
  const groups=grouped?
    discover(library.filter(id=>!asked.includes(id)),recents,current,size||joined)
      .map(group=>({...group,ids:playableFirst(group.ids)})):[
      {title:searching?closest?'Closest games':'Search results':viewTitle,
        ids:searching||sort?ordered(library,order,size||joined,saved,recents):
          playableFirst(ordered(library,order,size||joined,saved,recents))},
    ]
  if(asked.length)groups.unshift({title:'Your friends want',ids:playableFirst(asked)})
  function navigate(name:string){
    edit(false)
    setTag(name)
    setSort('')
    window.scrollTo(0,0)
  }
  function shuffle(){
    const next=suggestNext(suggestions,recents,looking)
    if(incoming)receive(next&&incoming.family?{id:next,family:true}:undefined)
    setLooking(next)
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
    dismissPreview()
    if(!list.some(allowed)&&tag==='Hidden')navigate('Discover')
  }
  function finishChange(undo:boolean){
    if(change&&undo){
      store(change.key,change.previous)
      if(change.key==='saved')setSaved(change.previous)
      else{
        setHidden(change.previous)
        if(!change.previous.some(allowed)&&tag==='Hidden')navigate('Discover')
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
  function toggleFamily(){
    setFamily(!family)
    rememberFamily(!family)
    if(!family&&(tag==='Custom packs'||tag===holidayTopic||tag==='Hidden'&&!hidden.some(isFamilyGame)||
      (tag==='Recently played'||tag==='Unplayed')&&!recents.some(isFamilyGame)))navigate('Discover')
  }
  function restoreVisible(){
    const left=hidden.filter(id=>!allowed(id))
    setChange({key:'hidden',previous:hidden,message:'Hidden games restored'})
    setHidden(left)
    store('hidden',left)
    clear()
  }
  const placeholder=wide?browsingSaved?'Search games and lineups':'Search games':'Search'
  const field=<div className="search-field catalog-search">
    <Search/>
    <input ref={search} type="search" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
      enterKeyHint="search" placeholder={placeholder} maxLength={150}
      aria-label="Search games" aria-keyshortcuts="/" aria-description="Press the down arrow to move to the first result."
      value={query} onChange={event=>{
        setQuery(event.target.value)
        setSort('')
        window.scrollTo(0,0)
      }}
      onFocus={e=>{
        e.target.placeholder=browsingSaved?'Game or lineup name':family?'Try “easy science”':'Try “hard NBA trivia”'
        if(!wide){edit(true);window.scrollTo(0,0)}
      }}
      onBlur={e=>{e.target.placeholder=placeholder}}
      onKeyDown={e=>{
        if(e.nativeEvent.isComposing)return
        if(e.key==='Escape'){
          e.preventDefault()
          setQuery('')
          setSort('')
          finishSearch()
        }else if(e.key==='ArrowDown'||e.key==='Enter'&&wide){
          e.preventDefault()
          focusGames()
        }else if(e.key==='Enter')finishSearch()
      }}/>
    {query?<button aria-label="Clear search" onClick={()=>{
      setQuery('')
      setSort('')
      if(!wide)finishSearch()
      else search.current?.focus()
    }}><X/></button>:<kbd>/</kbd>}
  </div>
  const random=<button className="surprise" aria-label="Suggest a game" title="Surprise me"
    disabled={!suggestions.length||tag==='Hidden'} onClick={shuffle}><Shuffle/><span>Surprise me</span></button>
  const hasScope=tag!=='Discover'&&tag!=='All games'
  const scopeLabel=[hasScope&&tag!=='Hidden'&&tag,parsed.text&&'“'+(query.trim().toLowerCase()===parsed.text?query.trim():parsed.text)+'”']
    .filter(Boolean).join(' · ')
  const unscopedCount=hasScope?count('All games'):0
  const correction=searching&&!tooMany&&!matches.length?spellingSuggestion(query,family):undefined
  const empty=!library.length
  const pocketAvailable=!changing&&!tvPending&&import.meta.env.VITE_TRANSPORT!=='cloud'
  const pocket=pocketAvailable&&!tooMany&&!hasScope&&pocketSearch(parsed.text)
  const hiddenMatches=empty&&tag!=='Hidden'&&matches.some(id=>hidden.includes(id)&&fits(id,options))
  const blockedTopic=empty&&!matches.length&&family&&!!discoveryResults(parsed.text,false).ids.length
  const recovery=empty&&!tooMany?recoverFilter(choices,options):undefined
  const required=empty&&choices.length&&size?Math.min(...choices.map(id=>games[id].min)):0
  const smallGroup=required>size
  const noSaved=tag==='Saved'&&!saved.some(allowed)&&!searching
  const familyPrompt=!family&&!changing&&asksForFamily(parsed.text)
  const needsPhone=withoutPhones(parsed.text)
  const headline=tooMany?'Up to 12 players per room':noSaved?'Save your favorite games':
    familyPrompt?'Try Family mode':needsPhone?'One phone is enough':
    smallGroup?'Needs '+required+' or more players':blockedTopic?'Outside Family mode':'No matching games'
  const help=tooMany?'Split into teams and share one phone per team.':
    noSaved&&family&&saved.length?'Only family games appear here while Family mode is on.':
    noSaved?'Tap the bookmark on a game to keep it here.':
    familyPrompt?'Limit games and topics for the room. Player messages aren’t filtered.':
    needsPhone?'You’ll need at least one device. Pass a phone around or share it in pairs.':
    smallGroup?(choices.length===1?games[choices[0]].title:'These games')+' won’t work for your group size.':
    blockedTopic?'Try a different game or topic from the family collection.':
    hiddenMatches?'A matching game is hidden on this device.':
    recovery?'Try changing one filter to find a match.':
    correction?'Did you mean this?':'Try a different game, topic or group size.'
  const navigation=<LibraryNav tag={tag} select={navigate} count={count} savedOrders={orders.length} hasPlayed={recents.some(allowed)} hasHidden={!!visibleHidden.length} family={family}/>
  return <main className="library shell" aria-label="Game library">
    <button className="skip-catalog" onClick={focusGames}>Skip to games</button>
    {wide&&navigation}
    <div className={'catalog'+(searchSlot&&wide?' header-search':'')+(changing?' changing':'')+(searchingGames?' searching-games':'')}>
      <div className="catalog-intro">
        <div>
          <h1 tabIndex={-1}>{current?'Change game':<><span>Pick a game</span><span className="plural-games">Games</span></>}</h1>
          <p role="status" className={tvPending?'cast-ready':undefined}>{changing?'Keep the room and everyone in it.':
            tvPending?'Host a game to connect your TV.':!openLobby?'Host here. Friends scan a QR code to join.':
            wide?'Show the QR code on a shared screen, or host & play from your phone.':
            'Friends scan to join. Host & play includes you.'}</p>
        </div>
        {changing?<button className="cancel-library secondary" onClick={cancel}><X/>Cancel</button>:openLobby&&
          <section className="instant-room" aria-label="Start a room">
            <button className="primary" disabled={busy} onClick={()=>startLobby(false)} title="Host a room without taking a seat"><Plus/>Create room</button>
            <button className="secondary" disabled={busy} onClick={()=>startLobby(true)} aria-label="Host & play" title="Host & play on this device"><UserRoundPlus/><span>Host &amp; play</span></button>
          </section>}
      </div>
      {!changing&&<GroupStrip family={family} launch={startPlan} busy={busy}/>}
      <div className="catalog-controls">
        {searchSlot&&wide?createPortal(field,searchSlot):field}
        {searchingGames&&<button className="search-done" onClick={finishSearch}>Done</button>}
        <button className="find-game" aria-haspopup="dialog" disabled={tooMany} title={tooMany?headline:undefined}
          onClick={()=>find(true)}><Sparkles/>Pick for us</button>
        <PlayerCount size={size} change={n=>filter({...options,size:n})}/>
        <button className="tune-mode" aria-label="Filter games" aria-haspopup="dialog" title="Filter games"
          onClick={()=>tune(true)}><SlidersHorizontal/><span>Filters</span>{extras>0&&<b>{extras}</b>}</button>
        {random}
        {changing?family&&<span className="family-lock"><ShieldCheck/>Family mode</span>:
          <button role="switch" aria-checked={family} className="family-mode" title="Use family-friendly games and topics"
            onClick={toggleFamily}>
            Family mode<i/>
          </button>}
      </div>
      {family&&!searchingGames&&<p role="status" className="family-note">Family games and topics only. Player messages aren’t filtered.</p>}
      {!wide&&!searchingGames&&navigation}
      {!searchingGames&&<ActiveFilters value={options} change={filter} count={library.length}/>}
      {searchingGames&&<div className="search-summary">
        {!searching&&!browsingSaved&&<div className="sample-searches" aria-label="Example searches">
          {[family?'Easy science':'Hard NBA trivia','No typing','5 min'].map(example=>
            <button key={example} onClick={()=>{setQuery(example);setSort('');search.current?.focus()}}>{example}</button>)}
        </div>}
        <p role="status">{[
          browsingSaved&&orders.length?orders.length+(orders.length===1?' lineup':' lineups'):'',
          pocket==='install'?'Get Taptrum':pocket&&empty?'3 games for one phone':library.length+(library.length===1?' game':' games'),hasScope?tag:'',size?size+(size===1?' player':' players'):'',
          options.maxMinutes?'Up to '+options.maxMinutes+' min':'',family?'Family mode':'',
        ].filter(Boolean).join(' · ')}</p>
      </div>}
      {wide&&holiday}
      {tag===holidayTopic&&<p className="season-note">These games start with holiday cards. You can switch back in the lobby.</p>}
      {tag==='Hidden'&&<div className="excluded-note"><span>Hidden on this device. Preview a game to restore it.</span>
        <button onClick={restoreVisible}>Restore all</button>
      </div>}
      {browsingSaved&&<SavedOrders family={family} busy={busy} launch={startPlan} filters={options}
        lists={orders} choices={orderChoices} searching={searching||searchingGames} reset={()=>clear('Saved')}
        filtered={!orders.length&&!!visibleOrders(lists,family,hidden,blank).length}/>}
      {!changing&&!family&&!searching&&!searchingGames&&(tag==='Custom packs'||tag==='Saved')&&
        <button className="prepare-cards" aria-haspopup="dialog" onClick={()=>prepare('choose')}>
          <Layers/><span><strong>My packs</strong><small>Make, edit or import cards before hosting.</small></span><ArrowRight/>
        </button>}
      {pocket&&(pocket==='phone'?<PocketLink/>:<SaveApp search={pocket}/>)}
      {!grouped&&entry}
      {empty&&(pocket||browsingSaved&&orders.length)?null:empty?
        <section className="no-results">
          {noSaved?<Bookmark/>:<SearchX/>}
          <h2><span role="status">{headline}</span></h2>
          <p>{help}</p>
          {familyPrompt&&<button className="search-correction" onClick={()=>{toggleFamily();clear()}}>
            <ShieldCheck/>Turn on Family mode
          </button>}
          {needsPhone&&<button className="search-correction" onClick={()=>{clear();setQuery('one phone')}}>
            <Search/>Games for one phone
          </button>}
          {recovery&&<button className="search-correction" onClick={()=>{filter(recovery.value);finishSearch()}}>
            <SlidersHorizontal/>{recovery.label}
          </button>}
          {correction&&<button className="search-correction" onClick={()=>{setQuery(correction);navigate('Discover')}}>
            <Search/>Search “{correction}”
          </button>}
          {unscopedCount>0&&(searching||extras>0||size>0)?
            <button className="secondary" onClick={()=>navigate('All games')}>Show {unscopedCount} {unscopedCount===1?'match':'matches'} in all games</button>:
            smallGroup?<button className="secondary" onClick={()=>{
              setQuery('')
              saveFilters({...blank,size})
              navigate('Discover')
            }}>Show games for {size}</button>:
            <button className="secondary" onClick={()=>clear()}>Browse games</button>}
          {visibleHidden.length>0&&tag!=='Hidden'&&<button className="view-excluded" onClick={()=>hiddenMatches?navigate('Hidden'):clear('Hidden')}><EyeOff/>View hidden games ({visibleHidden.length})</button>}
        </section>:
        (allShelves||!grouped?groups:groups.slice(0,2)).map(({title,ids},index)=>{
          const featured=grouped&&(title==='Party starters'||index===0&&ids.length===4)
          const cards=searchingGames?'rows':compact?'compact':featured||!grouped?'posters':'rows'
          const arrivals=!compact&&grouped&&index>0&&title==='Just added'&&ids.length>2
          const tiles=ids.map((id,i)=><GameTile key={id} id={id} players={size||joined} short={short(id)} thumb={!arrivals&&cards!=='posters'} saved={saved.includes(id)} priority={index===0&&i<(wide?4:2)}
            paused={!!looking||blocked}
            busy={busy} changing={changing} settings={preset(id)} choose={()=>launch(id)} preview={()=>setLooking(id)} save={()=>toggleSaved(id)}/>)
          if(arrivals)return (
            <NewGames key={title} count={ids.length} all={()=>navigate('New games')}>{tiles}</NewGames>
          )
          return <Fragment key={title}><section className="shelf" aria-labelledby={'shelf-'+index}>
            <div className="shelf-heading" hidden={searchingGames}>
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
            <div className={'deck '+cards} data-shelf={title}>{tiles}</div>
          </section>
          {!wide&&index===0&&holiday}
          {index===0&&grouped&&entry}
          </Fragment>
        })}
      {pocketAvailable&&grouped&&allShelves&&<PocketLink/>}

      {change&&!looking&&!tuning&&!finding?<UndoChange change={change} finish={finishChange}/>:<BackToTop/>}
    </div>
    {blocked&&<Modal close={dismissPreview}>
      <ModalTitle>{incoming.issue==='missing'?'Game unavailable':incoming.issue==='family'?'Family mode is on':'Settings unavailable'}</ModalTitle>
      <p role="alert">{incoming.issue==='missing'?'This link doesn’t match a game in the library.':
        incoming.issue==='family'?'This game isn’t in the family collection.':
        'The linked settings can’t be used here. You can still try the game with its usual rules.'}</p>
      <div className="dialog-actions">
        {incoming.id?<button className="primary" onClick={()=>{
          receive({id:incoming.id,family:incoming.family})
          setLooking(incoming.id)
        }}>Preview with defaults</button>:<button className="primary" onClick={dismissPreview}>
          {familyMode?'Browse family games':'Browse games'}
        </button>}
      </div>
    </Modal>}
    {!changing&&!looking&&!blocked&&<ImportQuizHistory preview={()=>setLooking('quiz')}/>}
    {!changing&&!looking&&!blocked&&!preparing&&<LineupArrival family={family} busy={busy} launch={startPlan}/>}
    {exploring&&!!ideas.length&&<Suspense fallback={<Modal close={()=>explore(false)}><ModalTitle>Opening ideas…</ModalTitle></Modal>}>
      <NightIdeas choices={ideas} size={size} family={family} busy={busy} launch={startPlan} close={()=>explore(false)}/>
    </Suspense>}
    <GameFinder key={JSON.stringify([tag,query,family,current,finderCount,options])} open={finding}
      current={current} initial={{...options,size:size||joined}} played={recents} family={family}
      busy={busy} launch={changing?undefined:startPlan}
      choices={finding?gameIds.filter(id=>!hidden.includes(id)&&allowed(id)&&!skipPicks.includes(id)):[]}
      wanted={wanted} scope={scopeLabel?{label:scopeLabel,ids:choices,preset}:undefined}
      close={()=>find(false)} preview={(id,size,options)=>{foundGame({size,joined,options});setLooking(id)}}/>
    {tuning&&<FilterGames value={options} choices={choices} hidden={visibleHidden.length} category={viewTitle} search={parsed.text}
      seeHidden={()=>clear('Hidden')} apply={value=>{filter(value);tune(false)}} close={()=>tune(false)}/>}
    {looking&&trying?<Modal key="practice" close={()=>rehearse(false)} className="practice-modal">
      <Suspense fallback={<ModalTitle>Opening practice…</ModalTitle>}>
        <Rehearsal game={looking} current={changing} launch={()=>launch(looking)} busy={busy} close={()=>rehearse(false)}/>
      </Suspense>
    </Modal>:looking&&<Modal key="rules" pinned close={dismissPreview} className="game-details" tools={
      <>{!finding&&suggestions.some(id=>id!==looking)&&tag!=='Hidden'&&<button className="icon" aria-label="Suggest another game" title="Suggest another game"
          onClick={shuffle}><Shuffle/></button>}
      <button className="icon save-preview" title={saved.includes(looking)?'Remove from saved':'Save game'}
        aria-label={'Save '+games[looking].title} aria-pressed={saved.includes(looking)} onClick={()=>toggleSaved(looking)}>
        <Bookmark fill={saved.includes(looking)?'currentColor':'none'}/>
      </button></>
    }>
      <HowTo game={looking} players={previewGroup?found.size:size||joined} short={previewGroup?0:short(looking)} best={bestWith(looking)}
        coverAction={<SharePreview key={looking} id={looking} family={family} options={selectedPreset(looking)}/>}>
        {incoming&&family&&<p className="preview-family"><ShieldCheck/>Family mode for this room</p>}
        <PreviewDetails id={looking} settings={selectedPreset(looking)}>
          <button ref={tryButton} className="try-round" onClick={()=>rehearse(true)} aria-haspopup="dialog"><Play/>Try a round</button>
        </PreviewDetails>
      </HowTo>
      {apart&&apartAdvice(looking)&&<p className="variant-hint"><b>Play apart</b> · {apartAdvice(looking)}</p>}
      {(looking==='quiz'||looking==='vault')&&<TakeQuizHistory/>}
      {!changing&&!family&&customGames.includes(looking)&&<button className="preview-pack text-button" aria-haspopup="dialog"
        onClick={()=>prepare(looking)}><Layers/>Make or open a custom pack</button>}
      <div className="preview-options">
        <button className="exclude-game" onClick={()=>toggleHidden(looking)}
          aria-label={hidden.includes(looking)?'Restore to library':'Hide on this device'}>
          {hidden.includes(looking)?<><Eye/>Restore game</>:<><EyeOff/>Hide game</>}
        </button>
      </div>
      <div className="launch-from-preview">
        {!changing&&<button className="secondary join-host" disabled={busy} title="Host and take a seat on this device"
          onClick={()=>launch(looking,true)}>Host &amp; play</button>}
        <button className="primary" disabled={busy} title={changing?undefined:'Open the lobby on this screen'}
          onClick={()=>launch(looking)}>{changing?'Choose game':'Host game'}<ArrowRight/></button>
      </div>
    </Modal>}
    {!changing&&!family&&preparing&&<Suspense fallback={null}>
      <MyPacks initial={preparing} busy={busy} launch={startPlan} close={()=>prepare(undefined)}/>
    </Suspense>}
  </main>
}
