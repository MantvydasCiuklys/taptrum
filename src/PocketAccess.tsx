import {useEffect,useState} from 'react'
import {ArrowRight,Download,Share,Smartphone} from 'lucide-react'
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

export function SaveApp(){
  const [ready,setReady]=useState<boolean>()
  const [help,explain]=useState(false)
  const [failed,report]=useState(false)
  const install=useInstall()
  useEffect(()=>{
    let active=true
    if(supported())void (dataSaver()?stored():savePack()).then(done=>{if(active)setReady(done)})
    return ()=>{active=false}
  },[])
  async function add(){
    if(install==='available'){
      report(!await requestInstall())
    }else explain(!help)
  }
  if(!supported())return null
  return <div className="save-app">
    <PocketLink/>
    <p role="status">{ready?'Saved for offline play. Live rooms need a connection.':
      ready===false?'Open Pocket games to save them for offline play.':'Checking offline games…'}</p>
    {install!=='hidden'&&<button type="button" disabled={install==='installing'} onClick={add}
      aria-expanded={install==='apple'||install==='android'?help:undefined} className="secondary">
      <Download/>{install==='installing'?'Installing…':install==='available'?'Install Taptrum':'Add to home screen'}
    </button>}
    {help&&install==='apple'&&<p>Open Taptrum in Safari. Tap <Share aria-label="Share"/> <b>Share</b>, then <b>Add to Home Screen</b> and <b>Add</b>.</p>}
    {help&&install==='android'&&<p>In Chrome, open the three-dot menu and choose <b>Add to Home screen</b>. Select <b>Install</b> or <b>Create shortcut</b>.</p>}
    {failed&&<p role="status">Open your browser menu to install Taptrum.</p>}
  </div>
}
