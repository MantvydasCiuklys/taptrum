import {useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArrowUp,Bookmark,Check,ChevronRight,ExternalLink,Link2,Share2,ShieldCheck,X} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {dismissLink} from './backButton'
import {GameArt} from './GameArt'
import {games} from './games'
import {ShareLink} from './SharePreview'
import {durationText,lengthOf,loadLists,MAX,saveLists,type Lineup} from './lineups'
import {fits,type Options} from './filters'
import {isFamilyGame} from '../shared/family.mjs'
import {currentPreset,describePreset,familyCompatible,lineupPath,parseLineup,type Preset} from './lineupLink'
import type {LaunchOptions} from './discovery'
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

function KeepOrder({ids}:{ids:Game[]}){
  const order=ids.slice(-MAX)
  const [error,setError]=useState(false)
  const [saved,setSaved]=useState(()=>loadLists().some(list=>list.games.join()===order.join()))
  function save(){
    const title=games[order[0]].title+(order.length>1?' + '+(order.length-1):'')
    const lists=loadLists()
    const ok=lists.some(list=>list.games.join()===order.join())||saveLists([{title,games:order},...lists])
    if(ok)window.dispatchEvent(new Event(savedOrderEvent))
    setError(!ok)
    setSaved(ok)
  }
  return <>
    <button className="keep-order" disabled={saved} onClick={save} aria-live="polite">
      {saved?<Check/>:<Bookmark/>}
      {saved?'Order saved on this device':ids.length>MAX?'Save the six upcoming games':'Save game order'}
    </button>
    {error&&<p role="alert">Couldn’t save on this device. Check your browser storage.</p>}
  </>
}

type StartPlan={
  family:boolean
  busy:boolean
  launch:(id:Game,options:LaunchOptions)=>void
}

// Discovery and in-room lineups share the same order store. Rearranging
// a draft never edits the saved version. Only games go in a share link.
export function PlanPreview({initial,title,players,family,busy,launch,close}:StartPlan&{
  initial:Game[];title?:string;players:number;close:()=>void
}){
  const [ids,update]=useState(initial)
  const [sharing,share]=useState(false)
  const path=lineupPath({ids,family,preset:{}})
  function start(playHere:boolean){
    if(path&&!busy)launch(ids[0],{family,playHere,lineup:ids.slice(1)})
  }
  return createPortal(<Modal pinned close={close} className="shared-lineup plan-preview">
    <ModalTitle>{title||'Your lineup'}</ModalTitle>
    <p>{players>0&&durationText(lengthOf(ids,players),'About ')+' for '+players+(players===1?' player.':' players.')}
      {ids.length>1?' The first game opens in the lobby. The others wait in your queue.':' Change the settings in the lobby.'}</p>
    <GameOrder ids={ids} family={family} update={update}/>
    <div className="plan-options">
      <KeepOrder key={ids.join()} ids={ids}/>
      {path&&<button aria-haspopup="dialog" className="share-order" onClick={()=>share(true)}><Share2/>Share lineup</button>}
    </div>
    <div className="shared-actions">
      <button className="secondary" disabled={!path||busy} onClick={()=>start(true)}>Host &amp; play</button>
      <button className="primary" disabled={!path||busy} onClick={()=>start(false)}>Create room</button>
    </div>
    {sharing&&path&&<ShareLink path={path} close={()=>share(false)} title="Share lineup" card={{kind:'lineup',ids}}
      message="Here’s a game night to try on Taptrum." help="Scan to preview the lineup and start a new room."/>}
  </Modal>,document.body)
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
  const eligible=lists.filter(item=>item.games.every(id=>
    !hidden.includes(id)&&(!family||isFamilyGame(id))&&fits(id,filters)))
  if(!eligible.length)return null
  return <section className="saved-orders">
    <h2>Saved lineups</h2>
    <div>{eligible.map((item,i)=><button key={i} aria-haspopup="dialog" onClick={()=>select(item)}>
      <GameArt id={item.games[0]} size="thumb"/>
      <span><strong>{item.title}</strong><small>{item.games.length} {item.games.length===1?'game':'games'} · {Math.max(...item.games.map(id=>games[id].min))}–12 players</small></span>
      <ChevronRight/>
    </button>)}</div>
    {chosen&&<PlanPreview initial={chosen.games} title={chosen.title} players={filters.size} family={family} busy={busy}
      launch={launch} close={()=>select(undefined)}/>}
  </section>
}

type Arrival={
  family:boolean
  busy?:boolean
  launch?:(id:Game,options:LaunchOptions)=>void
}
export function LineupArrival({family,busy,launch}:Arrival){
  const [hash,setHash]=useState(location.hash)
  const [settings,setSettings]=useState(true)
  useEffect(()=>{
    function update(){setHash(location.hash);setSettings(true)}
    window.addEventListener('hashchange',update)
    return ()=>window.removeEventListener('hashchange',update)
  },[])
  const plan=parseLineup(hash)
  if(plan===undefined)return null
  function close(){
    dismissLink(hash)
    setHash('')
  }
  const allowed=plan&&(!family||familyCompatible(plan))
  function host(playHere:boolean){
    if(!launch||!plan||!allowed||busy)return
    close()
    launch(plan.ids[0],{...(settings?plan.preset:{}),lineup:plan.ids.slice(1),family:family||plan.family,playHere})
  }
  return createPortal(<Modal pinned close={close} className="shared-lineup">
    {allowed?<><ModalTitle>Shared lineup</ModalTitle>
      <p>{launch?'Start a new room with these games in order. Change any settings in the lobby.':
        'You’re already in a room. Save this order or open it in a new tab to host separately.'}</p>
      <GameOrder ids={plan.ids} family={family||plan.family}/>
      {launch&&<IncludeSettings preset={plan.preset} value={settings} change={setSettings}/>}
      <KeepOrder key={hash} ids={plan.ids}/>
      <div className="shared-actions">
        {launch?<><button className="secondary" disabled={busy} onClick={()=>host(true)}>Host &amp; play</button>
          <button className="primary" disabled={busy} onClick={()=>host(false)}>Create room</button></>:
          <a className="primary" href={lineupPath({...plan,family:family||plan.family})}
            target="_blank" rel="noopener noreferrer">Open separately<ExternalLink/></a>}
      </div>
    </>:<>
      <ModalTitle>{plan?'Family mode is on':'Invalid lineup link'}</ModalTitle>
      <p>{plan?'This lineup includes a game or topic outside the family collection.':
        'This link is incomplete or includes an unavailable game or setting. Ask for a new link.'}</p>
      <div className="shared-actions"><button className="primary" onClick={close}>Close lineup</button></div>
    </>}
  </Modal>,document.body)
}
