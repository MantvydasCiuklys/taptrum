import {Component,useEffect,useState,type ReactNode} from 'react'
import {useAuth,useClerk} from '@clerk/react'
import {ChevronRight,Users} from 'lucide-react'
import {ClerkHost} from './ClerkHost'
import {Modal,ModalTitle} from './Dialog'
import {groupCall,returnToSaving,saver,seatCall,type Group} from './groups'
import type {Room} from './protocol'
import './groups.css'

const close=()=>{returnToSaving(null);saver.set(false)}

function Failed(){
  return <Modal close={close} className="save-group">
    <ModalTitle>Sign-in isn’t available</ModalTitle>
    <p>Check your connection and try again. Your game isn’t affected.</p>
    <button className="secondary" onClick={close}>Close</button>
  </Modal>
}
class Contain extends Component<{children:ReactNode}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?<Failed/>:this.props.children}
}

function Steps({room}:{room:Room}){
  const {isLoaded,isSignedIn,getToken}=useAuth()
  const clerk=useClerk()
  const [signing,sign]=useState(false)
  const [late,setLate]=useState(false)
  const [groups,setGroups]=useState<Group[]>()
  const [name,setName]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [loadError,problem]=useState('')
  const [attempt,retry]=useState(0)
  const [target,review]=useState<Group>()

  useEffect(()=>{
    if(isLoaded)return
    const timer=window.setTimeout(()=>setLate(true),10_000)
    return ()=>window.clearTimeout(timer)
  },[isLoaded])
  // Our dialog would cover Clerk's, so hide it until Clerk's has closed.
  useEffect(()=>{
    if(!signing)return
    let ticks=0,seen=false
    const timer=window.setInterval(()=>{
      const visible=!!document.querySelector('.cl-modalBackdrop')
      seen||=visible
      if(!visible&&(seen||++ticks>20))sign(false)
    },300)
    return ()=>window.clearInterval(timer)
  },[signing])
  useEffect(()=>{
    if(!isSignedIn)return
    let active=true
    problem('')
    returnToSaving(null)
    void getToken().then(token=>groupCall<{groups:Group[]}>('list',{},token)).then(reply=>{
      if(!active)return
      if(reply.ok)setGroups(reply.groups)
      else problem(reply.error)
    },()=>{if(active)problem('Couldn’t check your sign-in. Please try again.')})
    return ()=>{active=false}
  },[isSignedIn,attempt])

  async function submit(action:'save'|'open',data:object){
    setBusy(true)
    setError('')
    const token=await getToken().catch(()=>null)
    const reply=await seatCall(action,data,token)
    setBusy(false)
    if(reply.ok)close()
    else setError(reply.error)
  }

  if(late&&!isLoaded)return <Failed/>
  if(isLoaded&&!isSignedIn){
    if(signing)return null
    return <Modal close={close} className="save-group">
      <Users className="group-mark"/>
      <ModalTitle>Save this group</ModalTitle>
      <p>Keep everyone’s wins for next time. Sign in so you can open the group again from any device. Players don’t need an account.</p>
      <button className="primary" onClick={()=>{
        returnToSaving(room.code)
        sign(true)
        const back=location.origin+'/'
        clerk.openSignIn({forceRedirectUrl:back,signUpForceRedirectUrl:back})
      }}>Sign in to save</button>
    </Modal>
  }
  if(!isLoaded||!groups)return <Modal close={close} className="save-group">
    <ModalTitle>Save this group</ModalTitle>
    {loadError?<><p role="alert" className="form-error">{loadError}</p>
      <button className="text-button" onClick={()=>retry(n=>n+1)}>Try again</button>
    </>:<p role="status">Checking saved groups…</p>}
  </Modal>
  if(target)return <Modal close={close} className="save-group">
    <ModalTitle>Add tonight to {target.name}?</ModalTitle>
    <p>Players in this room can see the group’s past games and wins. New results go to this group until the room closes. Each player can opt out on their phone.</p>
    {error&&<p role="alert" className="form-error">{error}</p>}
    <div className="dialog-actions">
      <button className="secondary" disabled={busy} onClick={()=>{review(undefined);setError('')}}>Back</button>
      <button className="primary" disabled={busy} onClick={()=>void submit('open',{group:target.id})}>{busy?'Saving…':'Add tonight'}</button>
    </div>
  </Modal>
  return <Modal close={close} className="save-group">
    <ModalTitle>Save this group</ModalTitle>
    <p>Players in the room can see the group’s names, icons, games and wins. They can opt out on their phones. Answers, drawings and photos aren’t saved.</p>
    <form className="join-form" onSubmit={e=>{
      e.preventDefault()
      if(!busy&&name.trim())void submit('save',{name})
    }}>
      <label>Group name<input autoFocus maxLength={30} placeholder="Friday crew" value={name}
        onChange={e=>{setName(e.target.value);setError('')}}/></label>
      {error&&<p role="alert" className="form-error">{error}</p>}
      <button className="primary" disabled={busy||!name.trim()}>{busy?'Saving…':'Save group'}</button>
    </form>
    {groups.length>0&&<section className="existing-groups">
      <h3>Or add tonight to</h3>
      {groups.map(g=><button key={g.id} className="secondary" disabled={busy}
        onClick={()=>{review(g);setError('')}}>{g.name}<ChevronRight/></button>)}
    </section>}
  </Modal>
}

export default function SaveGroup({room}:{room:Room}){
  return <Contain><ClerkHost><Steps room={room}/></ClerkHost></Contain>
}
