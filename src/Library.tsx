import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {createPortal} from 'react-dom'
import { ArrowRight, ArrowUp, ArrowDownUp, Bookmark, LayoutGrid, List, Search, SearchX, Shuffle, EyeOff, Eye, SlidersHorizontal, Snowflake, X } from 'lucide-react'
import {Picker} from './Picker'
import {GameTile} from './GameTile'
import NewGames from './NewGames'
import LibraryNav from './LibraryNav'
import {discover,defaultOrder,ordered,inCollection,personalList} from './catalog'
import {Modal,ModalTitle} from './Dialog'
import FilterGames,{ActiveFilters,PlayerCount} from './FilterGames'
import {apartAdvice,hiddenGames,blank,fits,type Options} from './filters'
import {HowTo} from './Home'
import {foundAsTyped,matchGames,parseDiscovery} from './discovery'
import {searchedTopic} from '../shared/search-topics.mjs'
import {holidayGames,holidayTopic,inHolidaySeason} from './season'
import {suggestNext} from './suggest'
import {linkedGame,syncPreview} from './previewLinks'
import {GroupStrip} from './GroupStrip'
import SharePreview from './SharePreview'
import {TakeQuizHistory,ImportQuizHistory} from './QuizTransfer'
import { games } from './games'
import { restore, store } from './preferences'
import type { Game } from './protocol'

const Rehearsal=lazy(()=>import('./practice/Rehearsal'))
type LibraryProps={
  busy:boolean
  choose:(id:Game,topics?:string[])=>void
  searchSlot?:HTMLDivElement|null
  tvPending?:boolean
  current?:Game
  joined?:number
  cancel?:()=>void
  wanted?:Game[]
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

const together=new Intl.ListFormat('en')

export default function Library({busy,choose:pick,current,joined=0,cancel,searchSlot,tvPending,wanted=[]}:LibraryProps){
  const [wide,setWide]=useState(()=>matchMedia('(min-width: 960px)').matches)
  useEffect(()=>{
    const media=matchMedia('(min-width: 960px)')
    const update=()=>setWide(media.matches)
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[])
  const [looking,setLooking] = useState<Game|undefined>(()=>current?undefined:linkedGame())
  useEffect(()=>{if(!current)syncPreview(looking)},[current,looking])
  const [trying,rehearse]=useState(false)
  // The details dialog is remounted when practice closes.
  const tryButton=useRef<HTMLButtonElement>(null)
  const wasTrying=useRef(false)
  useLayoutEffect(()=>{
    if(wasTrying.current&&!trying)tryButton.current?.focus({preventScroll:true})
    wasTrying.current=trying
  },[trying])
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('Discover')
  const [sort,setSort]=useState('')
  const [preferences,saveFilters] = useState<Options>(blank)
  const [tuning,tune] = useState(false)
  const [hidden,setHidden] = useState<Game[]>(hiddenGames)
  const [change,setChange]=useState<LibraryChange>()
  const parsed=parseDiscovery(query)
  const tooMany=parsed.size>12
  // A game picked from the holiday shelf deals its holiday cards, and one
  // found by searching for a category starts with that category.
  const topicFor=(id:Game)=>tag===holidayTopic&&holidayGames.includes(id)?holidayTopic:searchedTopic(id,parsed.text)
  function choose(id:Game){
    const topic=topicFor(id)
    pick(id,topic?[topic]:undefined)
  }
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
  // Escape goes back to the room, as it closes the dialogs. A menu, a dialog
  // or a typed search gets the key first.
  const leave=useRef(cancel)
  leave.current=cancel
  useEffect(()=>{
    if(!current)return
    function escape(e:KeyboardEvent){
      if(e.key!=='Escape'||e.defaultPrevented||e.isComposing||document.querySelector('dialog[open]'))return
      if((e.target as HTMLElement).closest('input')?.value)return
      leave.current?.()
    }
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[current])
  const apart=options.needs.includes('apart')
  const matches=matchGames(parsed.text)
  // People may still be arriving, so games that need more stay in the list,
  // after the ones this room can play now.
  const short=(id:Game)=>size?0:joined&&games[id].min>joined?games[id].min-joined:0
  const playableFirst=(ids:Game[])=>ids.slice().sort((a,b)=>Number(short(a)>0)-Number(short(b)>0))
  const eligible=tooMany?[]:matches.filter(id=>fits(id,options))
  const belongs=(category:string,id:Game)=>inCollection(category,id,saved,recents,hidden)
  const count=(category:string)=>eligible.filter(id=>belongs(category,id)).length
  const choices=matches.filter(id=>belongs(tag,id))
  const library=eligible.filter(id=>belongs(tag,id))
  if(apart&&!parsed.text&&tag==='Discover'&&!sort){
    const first=new Set<Game>(['draw','mood','quiz','imposter'])
    library.sort((a,b)=>Number(first.has(b))-Number(first.has(a)))
  }
  const searching=!!query.trim()
  const suggestions=library.filter(id=>id!==current)
  const topical=new Map<string,string[]>()
  if(searching)for(const id of library){
    const topic=topicFor(id)
    if(topic)topical.set(topic,[...topical.get(topic)??[],games[id].title])
  }
  const grouped=tag==='Discover'&&!searching&&!extras
  const standard=defaultOrder(tag,parsed.text)
  const order=sort||standard
  const festive=grouped&&inHolidaySeason()&&holidayGames.some(id=>library.includes(id))
  const viewTitle=tag==='Discover'?'All games':tag
  const groups=grouped?discover(playableFirst(library),recents,current).map(group=>({...group,ids:playableFirst(group.ids)})):[
    {title:!searching?viewTitle:library.length&&!foundAsTyped(parsed.text,library[0])?'Closest games':'Search results',ids:searching||sort?ordered(library,order,size,saved,recents):playableFirst(ordered(library,order,size,saved,recents))},
  ]
  const asked=wanted.filter(id=>id!==current&&library.includes(id))
  if(grouped&&asked.length)groups.unshift({title:'Your friends want',ids:asked})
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
      onFocus={e=>{e.target.placeholder='Try “quiet for 5”'}}
      onBlur={e=>{e.target.placeholder='Search games'}}
      onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing)e.currentTarget.blur()}}/>
    {query?<button aria-label="Clear search" onClick={()=>{setQuery('');setSort('');search.current?.focus()}}><X/></button>:<kbd>/</kbd>}
  </div>
  const random=<button className="surprise" aria-label="Surprise me"
    disabled={!suggestions.length||tag==='Hidden'} onClick={shuffle}><Shuffle/><span>Surprise me</span></button>
  const hasScope=tag!=='Discover'&&tag!=='All games'
  const unscopedCount=hasScope?count('All games'):0
  const navigation=<LibraryNav tag={tag} select={navigate} count={count} hasPlayed={!!recents.length} hasHidden={!!hidden.length}/>
  return <main className="library shell">
    {wide&&navigation}
    <div className={'catalog'+(searchSlot&&wide?' header-search':'')+(current?' changing':'')}>
      <div className="catalog-intro">
        <div>
          <h1 tabIndex={-1}>{current?'Change game':'Pick a game'}</h1>
          <p role="status" className={tvPending?'cast-ready':undefined}>{current?'Keep the room and everyone in it.':
            tvPending?'Host a game to connect your TV.':'Host here. Friends scan a QR code to join.'}</p>
        </div>
        {current?<button className="cancel-library secondary" onClick={cancel}><X/>Cancel</button>:random}
      </div>
      {!current&&<GroupStrip/>}
      <div className="catalog-controls">
        {searchSlot&&wide?createPortal(field,searchSlot):field}
        <PlayerCount size={size} change={n=>filter({...options,size:n})}/>
        <button className="tune-mode" aria-label="Filters" aria-haspopup="dialog" title="Filters"
          onClick={()=>tune(true)}><SlidersHorizontal/><span>Filters</span>{extras>0&&<b>{extras}</b>}</button>
        {current&&random}
      </div>
      {!wide&&navigation}
      <ActiveFilters value={options} change={filter} count={library.length}/>
      {festive&&<button className="season-shelf" onClick={()=>navigate(holidayTopic)}>
        <Snowflake/><span><b>Winter holiday party</b>{count(holidayTopic)} {count(holidayTopic)===1?'game':'games'} with Christmas and New Year cards</span><ArrowRight/>
      </button>}
      {tag===holidayTopic&&<p className="season-note">These games start with holiday cards. You can switch back in the lobby.</p>}
      {tag==='Hidden'&&<div className="excluded-note"><span>Hidden on this device. Preview a game to restore it.</span>
        <button onClick={()=>{setChange(undefined);setHidden([]);store('hidden',[]);clear()}}>Restore all</button>
      </div>}
      {library.length===0?
        <section className="no-results">
          {tag==='Saved' && !saved.length?<Bookmark/>:<SearchX/>}
          <h2>{tooMany?'Up to 12 players per room':tag==='Saved'&&!saved.length?'No saved games yet':parsed.text?<>Nothing for “{parsed.text}”</>:'No matching games'}</h2>
          <p>{tooMany?'Split into teams and share one phone per team.':tag==='Saved'&&!saved.length?'Tap the bookmark on a game to keep it here.':extras||size?'Try another search, or change the group size and filters.':'Try the name of a game, or a word like drawing, music or trivia.'}</p>
          {unscopedCount>0&&(searching||extras>0||size>0)?
            <button className="secondary" onClick={()=>navigate('All games')}>Show {unscopedCount} {unscopedCount===1?'match':'matches'} in all games</button>:
            size>0&&!tooMany&&searching&&matches.some(id=>fits(id,{...options,size:0}))?
            <button className="secondary" onClick={()=>filter({...options,size:0})}>Show for any group size</button>:
            <button className="secondary" onClick={()=>size>0&&searching&&!tooMany?(setQuery(''),saveFilters({...options})):clear()}>{size>0&&searching&&!tooMany?'Show games for '+size:'Browse games'}</button>}
          {hidden.length>0&&tag!=='Hidden'&&<button className="view-excluded" onClick={()=>clear('Hidden')}><EyeOff/>View hidden games ({hidden.length})</button>}
        </section>:
        groups.map(({title,ids},index)=>{
          const featured=grouped&&index===0&&ids.length===4
          const tiles=ids.map((id,i)=><GameTile key={id} id={id} players={size||joined} short={short(id)} saved={saved.includes(id)} priority={index===0&&i<6}
            busy={busy} changing={!!current} choose={()=>choose(id)} preview={()=>setLooking(id)} save={()=>toggleSaved(id)}/>)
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
            {!index&&topical.size>0&&<p className="topic-note">{[...topical].map(([topic,titles],i)=>
              together.format(titles)+(i?' with ':' will start with ')+topic).join(', ')}.</p>}
            <div className={'deck '+(compact?'compact':cards)}>{tiles}</div>
          </section>
        })}
      {change&&!looking&&!tuning?<UndoChange change={change} finish={finishChange}/>:<BackToTop/>}
    </div>
    {!current&&!looking&&<ImportQuizHistory preview={()=>setLooking('quiz')}/>}
    {tuning&&<FilterGames value={options} choices={choices} hidden={hidden.length} category={viewTitle} search={parsed.text}
      seeHidden={()=>clear('Hidden')} apply={value=>{filter(value);tune(false)}} close={()=>tune(false)}/>}
    {looking&&trying?<Modal key="practice" close={()=>rehearse(false)} className="practice-modal">
      <Suspense fallback={<ModalTitle>Opening practice…</ModalTitle>}>
        <Rehearsal game={looking} current={!!current} launch={()=>choose(looking)} busy={busy} close={()=>rehearse(false)}/>
      </Suspense>
    </Modal>:looking&&<Modal key="rules" pinned close={()=>setLooking(undefined)} className="game-details" tools={
      <button className="icon save-preview" title={saved.includes(looking)?'Remove from saved':'Save game'}
        aria-label={'Save '+games[looking].title} aria-pressed={saved.includes(looking)} onClick={()=>toggleSaved(looking)}>
        <Bookmark fill={saved.includes(looking)?'currentColor':'none'}/>
      </button>
    }>
      <HowTo game={looking} players={size}/>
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
        {suggestions.some(id=>id!==looking)&&tag!=='Hidden'&&<button className="secondary" aria-label="Suggest another game" title="Suggest another game"
          onClick={shuffle}><Shuffle/></button>}
        <button ref={tryButton} className="secondary try-round" onClick={()=>rehearse(true)}>Try a round</button>
        <button className="primary" disabled={busy} onClick={()=>choose(looking)}>{current?'Choose game':'Host game'}<ArrowRight/></button>
      </div>
    </Modal>}
  </main>
}
