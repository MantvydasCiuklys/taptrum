import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUp, ArrowUpRight, Bookmark, ChevronDown, CirclePlay, LayoutGrid, List, ListFilter, Search, SearchX, Shuffle, EyeOff, Eye, SlidersHorizontal, X } from 'lucide-react'
import { GameArt, GameMeta } from './GameArt'
import {Modal} from './Dialog'
import FilterGames,{ActiveFilters,PlayerCount} from './FilterGames'
import {hiddenGames,blank,fits,type Options} from './filters'
import {HowTo} from './Home'
import {matchGames,parseDiscovery} from './discovery'
import {suggestNext} from './suggest'
import {linkedGame,syncPreview} from './previewLinks'
import SharePreview from './SharePreview'
import {TakeQuizHistory,ImportQuizHistory} from './QuizTransfer'
import { games } from './games'
import { restore, store } from './preferences'
import {customGames} from '../shared/custom.mjs'
import type { Game } from './protocol'

const Rehearsal=lazy(()=>import('./practice/Rehearsal'))
const recentReleases:Game[]=['shop','cross','sky','rank','bill','lens','tales','shelf','buzzer','plot','setlist','spotted','museum','mosaic','vault','table','train','press','jobs','atlas','spotlight','mix']

type LibraryProps={
  busy:boolean
  choose:(id:Game)=>void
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

export function Library({busy,choose,current,joined=0,cancel}:LibraryProps){
  const [looking,setLooking] = useState<Game|undefined>(()=>current?undefined:linkedGame())
  useEffect(()=>{if(!current)syncPreview(looking)},[current,looking])
  const [trying,rehearse]=useState(false)
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('All games')
  const [preferences,saveFilters] = useState<Options>({...blank,size:joined})
  const [tuning,tune] = useState(false)
  const [hidden,setHidden] = useState<Game[]>(hiddenGames)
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
  const [saved, setSaved] = useState<Game[]>(()=>restore('saved',[]))
  const [compact,setCompact]=useState(()=>restore('compact',false))
  const [recents]=useState<Game[]>(()=>restore('recents',[]))
  const search = useRef<HTMLInputElement>(null)
  useEffect(()=>{
    function shortcut(e:KeyboardEvent){
      if(e.key==='/' && !document.querySelector('dialog[open]') && e.target!==search.current && !e.ctrlKey && !e.metaKey && !e.altKey){
        e.preventDefault()
        window.scrollTo(0,0)
        search.current?.focus()
      }
    }
    window.addEventListener('keydown',shortcut)
    return ()=>window.removeEventListener('keydown',shortcut)
  },[])
  const choices=matchGames(parsed.text).filter(id=>{
    const game=games[id]
    if(tag==='Hidden')return hidden.includes(id)
    if(hidden.includes(id))return false
    if(tag==='Saved')return saved.includes(id)
    if(tag==='New')return recentReleases.includes(id)
    if(tag==='Recently played')return recents.includes(id)
    if(tag==='Unplayed')return !recents.includes(id)
    if(tag==='Custom packs')return customGames.includes(id)
    return tag==='All games'||game.tags.includes(tag)
  })
  const library=tooMany?[]:choices.filter(id=>fits(id,options))
  const suggestions=library.filter(id=>id!==current)
  function shuffle(){
    setLooking(suggestNext(suggestions,recents,looking))
    document.querySelector('.game-details')?.scrollTo(0,0)
  }
  if(tag==='New')library.sort((a,b)=>recentReleases.indexOf(a)-recentReleases.indexOf(b))
  if(tag==='Recently played')library.sort((a,b)=>recents.indexOf(a)-recents.indexOf(b))
  function toggleSaved(id:Game){
    const value=saved.includes(id)?saved.filter(g=>g!==id):[...saved,id]
    setSaved(value)
    store('saved',value)
  }
  function toggleHidden(id:Game){
    const list=hidden.includes(id)?hidden.filter(game=>game!==id):[...hidden,id]
    setHidden(list)
    store('hidden',list)
    setLooking(undefined)
    if(!list.length&&tag==='Hidden')setTag('All games')
  }
  function clear(next='All games'){
    setTag(next)
    filter(blank)
    setQuery('')
    tune(false)
  }
  const filters=['All games','New','Social','Trivia','Guessing','Creative','Quick play']
  const extra=['Words','Skill','Teamwork','Bluffing','Music','Custom packs',...(recents.length?['Recently played','Unplayed']:[]),...(hidden.length?['Hidden']:[])]
  const allFilters=[...filters,...extra,'Saved']
  const more=extra.includes(tag)
  return <main className="library shell">
    <div className="intro">
      <div>
        <h1 tabIndex={-1}>{current?'Change game':'Pick a game'}</h1>
        <p>{current?'Keep the same room and everyone in it.':'Host on this screen. Friends join with their phones.'}</p>
      </div>
      <div className="library-search">
        <div className="search-field">
          <Search/>
          <input ref={search} type="search" autoComplete="off" enterKeyHint="search" placeholder="Search games"
            aria-label="Search games" value={query} onChange={event=>setQuery(event.target.value)}
            onFocus={e=>{e.target.placeholder='Try “quiet for 5”'}}
            onBlur={e=>{e.target.placeholder='Search games'}}
            onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing)e.currentTarget.blur()}}/>
          {query?<button aria-label="Clear search" onClick={()=>{setQuery('');search.current?.focus()}}><X/></button>:<kbd>/</kbd>}
        </div>
        <button className="view-mode tune-mode" aria-label="Filter games" aria-haspopup="dialog"
          title="Filter games" onClick={()=>tune(true)}><SlidersHorizontal/>{extras>0&&<b>{extras}</b>}</button>
        <button className="view-mode"  onClick={()=>{setCompact(!compact);store('compact',!compact)}}
          aria-label={compact?'Show large covers':'Show compact list'} title={compact?'Show large covers':'Show compact list'}>
          {compact?<LayoutGrid/>:<List/>}
        </button>
        {current&&<button className="secondary" onClick={cancel}><X/>Cancel</button>}
      </div>
    </div>
    <div className="tools">
      <div className="filters" aria-label="Filter games" role="group">
        {filters.map(name=><button key={name} onClick={e=>{setTag(name);e.currentTarget.scrollIntoView({block:'nearest',inline:'nearest'})}} aria-pressed={name===tag}>
          {name}
        </button>)}
        <label className={'size-filter more-genres'+(more?' selected':'')}>
          <span>{more?tag:'More'}</span><ChevronDown/>
          <select aria-label="More categories" value={more?tag:''} onChange={event=>setTag(event.target.value)}>
            <option value="" disabled>More categories</option>
            {extra.map(name=><option key={name}>{name}</option>)}
          </select>
        </label>
        <button aria-pressed={tag==='Saved'} onClick={()=>setTag(tag==='Saved'?'All games':'Saved')}><Bookmark/>Saved</button>
      </div>
      <label className="genre-filter size-filter">
        <ListFilter/><span>{tag==='All games'?'All games':tag}</span><ChevronDown/>
        <select value={tag} aria-label="Game category" onChange={event=>setTag(event.target.value)}>
          {allFilters.map(name=><option key={name}>{name}</option>)}
        </select>
      </label>
      <div className="filter-extra">
      <button className="saved-filter choose-random" aria-label="Saved games" title="Saved games" aria-pressed={tag==='Saved'}
        onClick={()=>setTag(tag==='Saved'?'All games':'Saved')}><Bookmark fill={tag==='Saved'?'currentColor':'none'}/></button>
      <button className="choose-random" aria-label="Suggest a game" title="Suggest a game"
        disabled={!suggestions.length||tag==='Hidden'} onClick={shuffle}><Shuffle/></button>
      <PlayerCount size={size} change={n=>filter({...options,size:n})}/>
      </div>
    </div>
    <ActiveFilters value={options} change={filter} count={library.length}/>
    {tag==='Hidden'&&<div className="excluded-note"><span>Hidden on this device. Preview a game to restore it.</span>
      <button onClick={()=>{setHidden([]);store('hidden',[]);clear()}}>Restore all</button>
    </div>}
    {library.length===0?
      <section className="no-results">
        {tag==='Saved' && !saved.length?<Bookmark/>:<SearchX/>}
        <h2>{tooMany?'Up to 12 players per room':tag==='Saved'&&!saved.length?'No saved games yet':'No matching games'}</h2>
        <p>{tooMany?'Try a smaller group, or split into teams and share a phone on each team.':tag==='Saved'&&!saved.length?'Tap the bookmark on a game to keep it here.':'Try a different search, group size or filter.'}</p>
        <button className="secondary" onClick={()=>clear()}>View all games</button>
        {hidden.length>0&&tag!=='Hidden'&&<button className="view-excluded" onClick={()=>clear('Hidden')}><EyeOff/>View hidden games ({hidden.length})</button>}
      </section>:
      <div className={'deck'+(compact?' compact':'')}>
        {library.map((id,i)=>{
          const game=games[id]
          const liked=saved.includes(id)
          return <article className="game-card" key={id}>
            <button type="button" className="cover" onClick={()=>choose(id)} aria-label={(current?'Choose ':'Host ')+game.title} disabled={busy}>
              <div className="art"><GameArt id={id} priority={i<6}/></div>
              <div className="card-copy">
                <div className="card-heading"><h2>{game.title}</h2><ArrowUpRight/></div>
                <p>{game.line}</p>
                <GameMeta id={id} players={size}/>
              </div>
            </button>
            <button className="preview-rules" aria-label={'Preview '+game.title} title="Preview game" onClick={()=>setLooking(id)}>
              <CirclePlay/><span>Preview</span>
            </button>
            <button className="bookmark"  title={liked?'Remove from saved':'Save game'} aria-pressed={liked} aria-label={'Save '+game.title} onClick={()=>toggleSaved(id)}>
              <Bookmark fill={liked?'currentColor':'none'}/>
            </button>
          </article>
        })}
      </div>}
    <BackToTop/>
    {!current&&!looking&&<ImportQuizHistory preview={()=>setLooking('quiz')}/>}
    {tuning&&<FilterGames value={options} choices={choices} hidden={hidden.length} category={tag} search={parsed.text}
      seeHidden={()=>clear('Hidden')} apply={value=>{filter(value);tune(false)}} close={()=>tune(false)}/>}
    {looking&&trying?<Modal key="practice" close={()=>rehearse(false)} className="practice-modal">
      <Suspense fallback={<h2 id="modal-title">Opening practice…</h2>}>
        <Rehearsal game={looking} current={!!current} launch={()=>choose(looking)} busy={busy} close={()=>rehearse(false)}/>
      </Suspense>
    </Modal>:looking&&<Modal key="rules" close={()=>setLooking(undefined)} className="game-details">
      <HowTo game={looking} players={size}/>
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
        <button className="secondary try-round" onClick={()=>rehearse(true)}>Try a round</button>
        <button className="primary" disabled={busy} onClick={()=>choose(looking)}>{current?'Choose game':'Host game'}<ArrowRight/></button>
      </div>
    </Modal>}
  </main>
}
