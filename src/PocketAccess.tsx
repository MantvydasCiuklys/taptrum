import {useEffect,useId,useLayoutEffect,useRef,useState} from 'react'
import {ArrowRight,Download,RefreshCw,Share,Smartphone,SquarePlus} from 'lucide-react'
import {requestInstall,useInstall} from './install'
import {dataSaver,savePack,stored,supported} from './pocket/register'
import './pocket-access.css'

export function PocketLink(){
  return <a className="pocket-link" href="/pocket.html">
    <span className="pocket-mark"><Smartphone aria-hidden="true"/></span>
    <span><b>Pocket games</b><small>Name Three, Scene Sprint and Odd Question on one phone.</small></span>
    <ArrowRight aria-hidden="true"/>
  </a>
}

export function pocketSearch(query:string){
  if(/^(?:(?:get|install|download) (?:the )?(?:taptrum )?(?:app|taptrum)|install|app|(?:add to )?home ?screen)$/.test(query))return 'install'
  if(/\b(?:offline|(?:no|without) (?:wi ?fi|internet|connection|signal|data))\b/.test(query))return 'offline'
  if(/\b(?:pocket|name (?:3|three)|scene sprint|odd question|(?:one|single|shared|1) (?:phone|device))\b/.test(query))return 'phone'
}

export function SaveApp({search}:{search?:'offline'|'install'}){
  const [ready,setReady]=useState<boolean>()
  const [attempt,save]=useState(0)
  const [help,explain]=useState(false)
  const [message,report]=useState('')
  const install=useInstall()
  const instructions=useRef<HTMLDivElement>(null)
  const id=useId()
  const manual=dataSaver()&&!attempt
  useEffect(()=>{
    let active=true
    if(supported())void (manual?stored():savePack()).then(done=>{if(active)setReady(done)})
    return ()=>{active=false}
  },[attempt,manual])
  useLayoutEffect(()=>{
    if(help||message)instructions.current?.scrollIntoView({block:'nearest'})
  },[help,message])
  async function add(){
    if(install==='available'){
      report('')
      explain(false)
      const result=await requestInstall()
      report(result==='accepted'?'Installation started.':result==='dismissed'?'':'Use your browser menu to install Taptrum.')
    }else explain(!help)
  }
  if(!supported())return search?<div className="save-app">
    <PocketLink/>
    <p>{search==='install'?'Bookmark Taptrum in your browser to return here.':'Offline games are unavailable in this browser.'}</p>
  </div>:null
  const guidance=install==='apple'||install==='android'
  return <div className="save-app">
    <PocketLink/>
    <p role="status">{ready?'Saved for offline play. Live rooms need a connection.':
      ready===false?manual?'Data Saver is on. Save these games when you’re ready.':'Couldn’t save offline games. Check your connection or storage.':
      attempt?'Saving offline games…':'Checking offline games…'}</p>
    {ready===false&&<button className="secondary" onClick={()=>{setReady(undefined);save(n=>n+1)}}>
      {manual?<><Download/>Save offline</>:<><RefreshCw/>Try again</>}
    </button>}
    {install!=='hidden'&&install!=='installed'&&<button type="button" disabled={install==='installing'} onClick={add}
      aria-controls={id} aria-expanded={guidance?help:undefined} className="secondary">
      <SquarePlus/>{install==='installing'?'Installing…':install==='available'?'Install Taptrum':'Add to home screen'}
    </button>}
    <div ref={instructions} id={id} role="status">
      {help&&install==='apple'&&<p>Open Taptrum in Safari. Tap <Share aria-hidden="true"/> <b>Share</b>, then <b>Add to Home Screen</b> and <b>Add</b>.</p>}
      {help&&install==='android'&&<p>In Chrome, open the three-dot menu and choose <b>Add to Home screen</b>. Select <b>Install</b> or <b>Create shortcut</b>.</p>}
      {message?<p>{message}</p>:search==='install'&&<>
        {install==='hidden'&&<p>Bookmark Taptrum in your browser to return here.</p>}
        {install==='installed'&&<p>Taptrum is already installed.</p>}
      </>}
    </div>
  </div>
}
