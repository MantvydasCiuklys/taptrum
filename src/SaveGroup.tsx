import {Component,useEffect,useState,type ReactNode} from 'react'
import {useAuth,useClerk} from '@clerk/react'
import {Check,Users} from 'lucide-react'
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
    returnToSaving(null)
    void getToken().then(token=>groupCall<{groups:Group[]}>('list',{},token)).then(reply=>{
      if(reply.ok)setGroups(reply.groups)
      else{setGroups([]);setError(reply.error)}
    },()=>{setGroups([]);setError('Couldn’t check your sign-in. Please try again.')})
  },[isSignedIn])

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
    <ModalTitle>Save this group</ModalTitle><p role="status">One moment…</p>
  </Modal>
  return <Modal close={close} className="save-group">
    <ModalTitle>Save this group</ModalTitle>
    <p>Stores player names, icons and wins, including tonight’s games. Answers, drawings and photos aren’t kept.</p>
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
        onClick={()=>void submit('open',{group:g.id})}><Check/>{g.name}</button>)}
    </section>}
  </Modal>
}

export default function SaveGroup({room}:{room:Room}){
  return <Contain><ClerkHost><Steps room={room}/></ClerkHost></Contain>
}
