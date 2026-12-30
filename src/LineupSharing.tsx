import {useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {Bookmark,Check,ExternalLink,Link2,Share2,ShieldCheck} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {GameArt} from './GameArt'
import {games} from './games'
import {ShareLink} from './SharePreview'
import {loadLists,MAX,saveLists} from './lineups'
import {currentPreset,describePreset,familyCompatible,lineupPath,parseLineup,type Preset} from './lineupLink'
import type {LaunchOptions} from './discovery'
import type {Game,Room} from './protocol'
import './lineup-sharing.css'

function GameOrder({ids,family}:{ids:Game[];family:boolean}){
  if(!ids.length)return null
  const min=Math.max(...ids.map(id=>games[id].min))
  return <>
    <div className="shared-stats">
      {ids.length} {ids.length===1?'game':'games'} · {min}–12 players
      {family&&<span><ShieldCheck/>Family mode</span>}
    </div>
    <ol className="shared-order">{ids.map((id,i)=><li key={i}>
      <span>{i+1}</span><GameArt id={id}/><strong>{games[id].title}</strong>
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
    {path&&<ShareLink path={path} close={()=>share(undefined)} title="Share lineup"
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

function KeepOrder({ids}:{ids:Game[]}){
  const order=ids.slice(-MAX)
  const [error,setError]=useState(false)
  const [saved,setSaved]=useState(()=>loadLists().some(list=>list.games.join()===order.join()))
  function save(){
    const title=games[order[0]].title+(order.length>1?' + '+(order.length-1):'')
    const lists=loadLists()
    const ok=lists.some(list=>list.games.join()===order.join())||saveLists([{title,games:order},...lists])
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
    const url=new URL(location.href)
    url.hash=''
    history.replaceState(history.state,'',url)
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
