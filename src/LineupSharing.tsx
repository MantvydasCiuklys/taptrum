import {useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArrowUp,Bookmark,Check,ChevronRight,ExternalLink,Link2,RotateCcw,Share2,ShieldCheck,X} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {dismissLink} from './backButton'
import {GameArt} from './GameArt'
import {games} from './games'
import {ShareLink} from './SharePreview'
import {chosenGroup,type Group} from './groups'
import {durationText,lengthOf,loadLists,MAX,saveLists,unavailableLists,type Lineup} from './lineups'
import {fits,type Options} from './filters'
import {isFamilyGame} from '../shared/family.mjs'
import {currentPreset,describePreset,familyCompatible,lineupPath,parseLineup,type Preset,type SharedLineup} from './lineupLink'
import type {LaunchOptions} from './discovery'
import {publicNight,type NightIdea} from './nightIdeas'
import type {Game,Room} from './protocol'
import './lineup-sharing.css'

function GameOrder({ids,family,update}:{ids:Game[];family:boolean;update?:(ids:Game[])=>void}){
  if(!ids.length)return null
  const min=Math.max(...ids.map(id=>games[id].min))
  function earlier(i:number){
    if(!update||!i)return
    const next=ids.slice()
    next.splice(i-1,2,ids[i],ids[i-1])
    update(next)
  }
  return <>
    <div className="shared-stats">
      {ids.length} {ids.length===1?'game':'games'} · {min}–12 players
      {family&&<span><ShieldCheck/>Family mode</span>}
    </div>
    <ol className="shared-order" aria-live={update?'polite':undefined}>{ids.map((id,i)=><li key={i}>
      <span>{i+1}</span><GameArt id={id} size="thumb"/><strong>{games[id].title}</strong>
      {update&&ids.length>1&&<div className="order-tools">
        <button className="icon" aria-disabled={!i} aria-label={'Move '+games[id].title+' earlier'}
          title="Move earlier" onClick={()=>earlier(i)}><ArrowUp/></button>
        <button className="icon" aria-label={'Remove '+games[id].title} title="Remove from this order"
          onClick={()=>update(ids.filter((_,index)=>index!==i))}><X/></button>
      </div>}
    </li>)}</ol>
  </>
}

function IncludeSettings({preset,value,change}:{preset:Preset;value:boolean;change:(on:boolean)=>void}){
  const description=describePreset(preset)
  if(!description)return null
  return <label className="shared-check">
    <input type="checkbox" checked={value} onChange={()=>change(!value)}/>
    <span>Use first game settings<small>{description}</small></span>
  </label>
}

function Outgoing({room,ids,includeOption,close}:{room:Room;ids:Game[];includeOption:boolean;close:()=>void}){
  const [include,setInclude]=useState(false)
  const [settings,setSettings]=useState(false)
  const [path,share]=useState<string>()
  const canInclude=includeOption&&!room.unpicked
  const addFirst=canInclude&&include
  const family=!!room.family
  const preset=addFirst?currentPreset(room):{}
  const order=addFirst?[room.game,...ids]:ids
  const url=lineupPath({ids:order,family,preset:settings?preset:{}})
  return createPortal(<Modal className="shared-lineup" pinned close={close}>
    <ModalTitle>Share lineup</ModalTitle>
    <p>Friends can host a fresh room. Your room code, players and custom content stay private.</p>
    {canInclude&&<label className="shared-check">
      <input type="checkbox" checked={include} onChange={()=>{setInclude(!include);setSettings(false)}}/>
      <span>Start with {games[room.game].title}<small>Include the current game before the queue.</small></span>
    </label>}
    <IncludeSettings preset={preset} value={settings} change={setSettings}/>
    <GameOrder ids={order} family={family}/>
    {!order.length?<p role="status">Include the current game or add games to the queue.</p>:
      !url&&<p role="alert">This lineup can’t be shared. Check the games and settings.</p>}
    <div className="shared-actions">
      <button className="primary" disabled={!url} onClick={()=>share(url)}><Link2/>Get link</button>
    </div>
    {path&&<ShareLink path={path} close={()=>share(undefined)} title="Share lineup" card={{kind:'lineup',ids:order}}
      message="Here’s a game night to try on Taptrum."
      help={path.length>1050?'Copy this lineup link to share your games.':'Scan to preview the lineup and start a new room.'}/>}
  </Modal>,document.body)
}

export function ShareLineup({room,ids,includeOption=false}:{room:Room;ids:Game[];includeOption?:boolean}){
  const [open,show]=useState(false)
  if(!ids.length&&(!includeOption||room.unpicked))return null
  return <>
    <button className="secondary small share-lineup" aria-label="Share lineup" aria-haspopup="dialog"
      title="Share lineup" onClick={()=>show(true)}><Share2/><span>Share</span></button>
    {open&&<Outgoing room={room} ids={ids} includeOption={includeOption} close={()=>show(false)}/>}
  </>
}

const savedOrderEvent='taptrum-order-saved'

function KeepOrder({ids,family,preset}:SharedLineup){
  const path=lineupPath({ids,family,preset})
  const matches=(list:Lineup)=>lineupPath({ids:list.games,family:!!list.family,preset:list.preset??{}})===path
  const [error,setError]=useState(false)
  const [saved,setSaved]=useState(()=>loadLists().some(matches))
  if(!path)return null
  function save(){
    const title=games[ids[0]].title+(ids.length>1?' + '+(ids.length-1):'')
    const lists=loadLists()
    const ok=lists.some(matches)||saveLists([{title,games:ids,family,preset},...lists])
    if(ok)window.dispatchEvent(new Event(savedOrderEvent))
    setError(!ok)
    setSaved(ok)
  }
  return <>
    <button className="keep-order" disabled={saved} onClick={save} aria-live="polite">
      {saved?<Check/>:<Bookmark/>}
      {saved?'Order saved on this device':Object.keys(preset).length?'Save order & settings':'Save game order'}
    </button>
    {error&&<p role="alert">Couldn’t save on this device. Check your browser storage.</p>}
  </>
}

export type StartPlan={
  family:boolean
  busy:boolean
  launch:(id:Game,options:LaunchOptions)=>void
}

// Discovery and in-room lineups share the same order store. Rearranging
// a draft never edits the saved version. Only games go in a share link.
export function PlanPreview({initial,title,players,family,busy,launch,close,preset={},choiceSettings,arrival,history,replayGroup,omitted=0,guide}:Omit<StartPlan,'launch'>&{
  initial:Game[];title?:string;players:number;close:()=>void;preset?:Preset;arrival?:boolean;launch?:StartPlan['launch'];history?:boolean;replayGroup?:Group;omitted?:number
  choiceSettings?:(id:Game)=>Preset|undefined
  guide?:{idea:NightIdea;tip:string}
}){
  const [ids,update]=useState(initial)
  const [sharing,share]=useState(false)
  const [settings,include]=useState(true)
  const selectedGroup=chosenGroup.use()
  const group=launch&&(replayGroup??selectedGroup)
  const [withGroup,attach]=useState(()=>!!group&&group.id===selectedGroup?.id)
  const sameFirst=ids[0]===initial[0]
  // Unlike a saved order, a recommendation can have a different topic
  // on every card. Reordering must pick up the new opener's own settings.
  const opener=choiceSettings?choiceSettings(ids[0])??{}:sameFirst?preset:{}
  const selected=settings?opener:{}
  const laterSettings=choiceSettings&&ids.slice(1).some(id=>!!choiceSettings(id))
  const path=lineupPath({ids,family,preset:selected})
  const changed=initial.join()!==ids.join()
  const occasion=publicNight(guide?.idea,ids)
  const excess=ids.length-MAX-1
  function start(playHere:boolean){
    if(!path||busy||!launch)return
    if(arrival)close()
    // A group belongs to the host. The link and local copy contain no
    // group name, access token, player or past result.
    if(group)chosenGroup.set(withGroup?group:null)
    launch(ids[0],{...selected,family,playHere,lineup:ids.slice(1)})
  }
  return createPortal(<Modal pinned close={close} className={'shared-lineup plan-preview'+(guide&&!group?' guided-plan':'')}>
    <ModalTitle>{title||'Your lineup'}</ModalTitle>
    {guide&&occasion?<p className="night-tip">{guide.tip}</p>:
      history?<p>{launch?'Start a fresh room or save this order for later.':'Keep the game order in Saved for next time.'} Players, scores, settings and custom content stay out.</p>:
      !launch?<p>You’re already in a room. Save this order or open it in a new tab to host separately.</p>:
      <p>{players>0&&durationText(lengthOf(ids,players),'About ')+' for '+players+(players===1?' player.':' players.')}
        {ids.length>1?' The first game opens in the lobby. The others wait in your queue.':' Change the settings in the lobby.'}</p>}
    {omitted>0&&<p role="status">Family mode left out {omitted} {omitted===1?'game':'games'} from this night.</p>}
    {group&&<label className="shared-check">
      <input type="checkbox" checked={withGroup} onChange={e=>attach(e.currentTarget.checked)}/>
      <span>Save new results to {group.name}<small>Players can see past games and wins. The group stays out of shared links.</small></span>
    </label>}
    <GameOrder ids={ids} family={family} update={update}/>
    {excess>0&&<p role="status">A new room fits seven games. Remove {excess===1?'one game':excess+' games'} to save this order.</p>}
    {excess>0&&<>
      <button className="reset-order text-button" onClick={()=>update(ids.slice(0,MAX+1))}>Keep the first seven</button>
      <button className="reset-order text-button" onClick={()=>update(ids.slice(-MAX-1))}>Keep the last seven</button>
    </>}
    {changed&&<button className="reset-order text-button" onClick={()=>update(initial)}><RotateCcw/>Reset order</button>}
    {laterSettings&&<p role="status">A lineup keeps settings for the first game only. Adjust later games in the lobby.</p>}
    {choiceSettings||sameFirst?<IncludeSettings preset={opener} value={settings} change={include}/>:
      describePreset(preset)&&<p role="status">{games[initial[0]].title} is no longer first. This order uses default settings.</p>}
    <div className="plan-options">
      <KeepOrder key={path} ids={ids} family={family} preset={selected}/>
      {path&&<button aria-haspopup="dialog" className="share-order" onClick={()=>share(true)}><Share2/>Share lineup</button>}
    </div>
    <div className="shared-actions">
      {history&&!launch?<button className="secondary" onClick={close}>Done</button>:
        launch?<><button className="secondary" disabled={!path||busy} onClick={()=>start(true)}>Host &amp; play</button>
        <button className="primary" disabled={!path||busy} onClick={()=>start(false)}>Create room</button></>:
        <a className="primary" href={path} target="_blank" rel="noopener noreferrer">Open separately<ExternalLink/></a>}
    </div>
    {sharing&&path&&<ShareLink path={path} close={()=>share(false)} title={occasion||'Share lineup'}
      card={{kind:'lineup',ids,idea:guide?.idea}}
      message={occasion?occasion+' · '+ids.length+' games on Taptrum.':'Here’s a game night to try on Taptrum.'} help={describePreset(selected)?
        'Includes the order and first game settings. No players, room code or custom cards.':
        'Includes the game order. No players, room code or custom cards.'}/>}
  </Modal>,document.body)
}

export type ReplayPlan=StartPlan&{group:Group}
export function HistoryLineup({ids,family,replay}:{ids:Game[];family:boolean;replay?:ReplayPlan}){
  const [open,show]=useState(false)
  if(!ids.length)return null
  if(ids.some(id=>!Object.hasOwn(games,id)))return <p>This night includes an unavailable game.</p>
  const playable=family?ids.filter(isFamilyGame):ids
  if(!playable.length)return <p>This order includes only games outside Family mode.</p>
  const title=replay?'Replay lineup':'Save as a lineup'
  const removed=ids.length-playable.length
  return <>
    {removed>0&&<p>{removed} {removed===1?'game is':'games are'} outside Family mode. Review the family games below.</p>}
    <button className="history-lineup text-button" aria-haspopup="dialog" onClick={()=>show(true)}>{replay?<RotateCcw/>:<Bookmark/>}{title}</button>
    {open&&<PlanPreview initial={playable} family={family} title={title} players={0} busy={!!replay?.busy}
      launch={replay?.launch} replayGroup={replay?.group} omitted={removed} history close={()=>show(false)}/>}
  </>
}

export function SavedOrders({family,busy,launch,hidden,filters}:StartPlan&{hidden:Game[];filters:Options}){
  const [lists,refresh]=useState(loadLists)
  const [chosen,select]=useState<Lineup>()
  useEffect(()=>{
    const update=()=>refresh(loadLists())
    window.addEventListener(savedOrderEvent,update)
    window.addEventListener('storage',update)
    return ()=>{
      window.removeEventListener(savedOrderEvent,update)
      window.removeEventListener('storage',update)
    }
  },[])
  const eligible=lists.filter(item=>(!family||familyCompatible({ids:item.games,family,preset:item.preset??{}}))&&
    item.games.every(id=>!hidden.includes(id)&&fits(id,filters)))
  const skipped=unavailableLists()
  if(!eligible.length&&!skipped)return null
  return <section className="saved-orders">
    <h2>Saved lineups</h2>
    {!!skipped&&<p role="status">Some saved lineups use unavailable games or settings. They’re still on this device.</p>}
    <div>{eligible.map((item,i)=><button key={i} aria-haspopup="dialog" onClick={()=>select(item)}>
      <GameArt id={item.games[0]} size="thumb"/>
      <span><strong>{item.title}</strong><small>{item.games.length} {item.games.length===1?'game':'games'} · {Math.max(...item.games.map(id=>games[id].min))}–12 players{item.family?' · Family':''}</small>
        {item.preset&&<small>{describePreset(item.preset)}</small>}</span>
      <ChevronRight/>
    </button>)}</div>
    {chosen&&<PlanPreview initial={chosen.games} title={chosen.title} players={filters.size} family={family||!!chosen.family} busy={busy}
      preset={chosen.preset} launch={launch} close={()=>select(undefined)}/>}
  </section>
}

type Arrival={
  family:boolean
  busy?:boolean
  launch?:(id:Game,options:LaunchOptions)=>void
}
export function LineupArrival({family,busy,launch}:Arrival){
  const [hash,setHash]=useState(location.hash)
  useEffect(()=>{
    function update(){setHash(location.hash)}
    window.addEventListener('hashchange',update)
    return ()=>window.removeEventListener('hashchange',update)
  },[])
  const plan=parseLineup(hash)
  if(plan===undefined)return null
  function close(){
    dismissLink(hash)
    setHash('')
  }
  if(plan&&(!family||familyCompatible(plan)))return <PlanPreview key={hash} initial={plan.ids} preset={plan.preset}
    family={family||plan.family} title="Shared lineup" players={0} launch={launch} busy={!!busy} close={close} arrival/>
  return createPortal(<Modal pinned close={close} className="shared-lineup">
      <ModalTitle>{plan?'Family mode is on':'Invalid lineup link'}</ModalTitle>
      <p>{plan?'This lineup includes a game or topic outside the family collection.':
        'This link is incomplete or includes an unavailable game or setting. Ask for a new link.'}</p>
      <div className="shared-actions"><button className="primary" onClick={close}>Close lineup</button></div>
  </Modal>,document.body)
}
