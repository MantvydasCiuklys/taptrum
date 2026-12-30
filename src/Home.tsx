import {ModalTitle} from './Dialog'
import {ScanButton} from './ScanButton'
import {parseScan} from './scanCode'
import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, ExternalLink, Pencil, RotateCcw } from 'lucide-react'
import type { Action } from './protocol'
import { restore } from './preferences'
import { previousPlayer } from './seats'
import Avatar, {avatarNames} from './Avatar'
import {Nickname} from './Nickname'

export function IconPicker({avatar,select,optional=false}:{avatar:number|null;select:(i:number)=>void;optional?:boolean}){
  const [open,toggle]=useState(false)
  const id=useId()
  return <fieldset className={optional?'optional-avatars':''}>
    <legend><span>Pick an icon{optional&&<span className="optional-icon">Optional</span>}</span>
      {optional&&<button type="button" className="avatar-disclose" aria-expanded={open} aria-controls={id}
        onClick={()=>toggle(!open)}>
        {avatar===null?<>Pick an icon <span className="optional-icon">Optional</span></>:
          <><Avatar index={avatar} size={28}/>{avatarNames[avatar]} · Change icon</>}
        <ChevronDown aria-hidden/>
      </button>}
    </legend>
    <div className="avatars" id={id}>{avatarNames.map((label,i)=><button key={i} type="button" aria-label={label}
      aria-pressed={avatar===i} onClick={()=>select(i)}>
      <Avatar index={i}/>{avatar===i&&<Check size={14}/>}
    </button>)}</div>
  </fieldset>
}

// Someone wants a name that belongs to a player whose phone is gone.
export type Return={name:string;asking:boolean}
export type Arrival='lobby'|'live'|'nextRound'|'nextGame'|'sharing'|'locked'|'full'|'missing'
const guidance:Record<Arrival,string>={
  lobby:'The lobby is open. Join from this phone.',
  live:'You can jump into the game now.',
  nextRound:'Game in progress. Join now to play next round.',
  nextGame:'Game in progress. Join now to save a spot for the next game.',
  sharing:'Everyone is sharing one phone. Join when the lobby reopens.',
  locked:'Room locked. Ask the host to unlock it for new players.',
  full:'Room full. Team up with a friend or wait for a spot.',
  missing:'Room not found. Check the code with the host.',
}
type CheckInvite=(code:string)=>Promise<Arrival|undefined>

function useArrival(code:string,linked:boolean,check?:CheckInvite){
  const [last,report]=useState<{code:string;status:Arrival}>()
  useEffect(()=>{
    if(!check||code.length!==4)return
    let current=true
    let pending=false
    let timer:number
    const refresh=async()=>{
      if(pending||document.hidden)return
      pending=true
      const status=await check(code).catch(()=>undefined)
      pending=false
      if(!current||!status)return
      report({code,status})
      if(status!=='missing'){
        const waiting=['locked','sharing','full'].includes(status)
        timer=window.setTimeout(refresh,waiting?6000:30000)
      }
    }
    const resume=()=>{clearTimeout(timer);void refresh()}
    timer=window.setTimeout(refresh,linked?0:300)
    document.addEventListener('visibilitychange',resume)
    return ()=>{current=false;clearTimeout(timer);document.removeEventListener('visibilitychange',resume)}
  },[check,code,linked])
  return check&&last?.code===code?last.status:undefined
}

type JoinProps={initialCode:string;onSubmit:(a:Action)=>void;busy:boolean;error:string;clearError:()=>void;hosting?:boolean;linked?:boolean;
  back?:Return|null;askBack?:()=>void;giveUp?:()=>void;checkInvite?:CheckInvite}

export function Join({initialCode,onSubmit,busy,error,clearError,hosting,linked,back,askBack,giveUp,checkInvite}:JoinProps) {
  const [name,setName] = useState(()=>{const saved=restore('name','');return typeof saved==='string'?saved.slice(0,16):''})
  const [code,setCode] = useState(initialCode)
  const [avatar,select] = useState<number|null>(()=>{
    const choice=restore<number|null>('avatar',null)
    return choice!==null&&Number.isInteger(choice)&&choice>=0&&choice<12?choice:null
  })
  const [codeNote,tell]=useState('')
  function fillCode(value:string){
    setCode(value)
    tell('')
    switchPlayer(false)
    if(error||back)clearError()
  }
  function enter(value:string){
    if(/:\/\/|[?]join=/.test(value)){
      const parsed=parseScan(value,'room')
      if(parsed.value)fillCode(parsed.value)
      else{setCode('');tell(parsed.problem??'Check your room link.')}
      return
    }
    setCode(value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,4))
    tell(/[0-9]/.test(value)?'Room codes have letters only.':'')
  }
  const [edit,editCode]=useState(!linked||initialCode.length!==4)
  const [alternate,switchPlayer]=useState(false)
  const resume=hosting?undefined:previousPlayer(code)
  const arrival=useArrival(code,!!linked&&!edit,back||resume&&!alternate?undefined:checkInvite)
  const hint=arrival?guidance[arrival]:undefined
  useEffect(()=>{
    if(arrival==='missing'&&!edit)editCode(true)
  },[arrival,edit])
  const alert=useRef<HTMLDivElement>(null)
  // Show what went wrong at the field that caused it, ready to be typed over.
  const wrong=error.startsWith('Room not found')?'code':/name is taken/.test(error)?'name':undefined
  const form=useRef<HTMLFormElement>(null)
  useEffect(()=>{
    if(!error)return
    if(wrong==='code')editCode(true)
    const field=wrong&&form.current?.querySelector<HTMLInputElement>('.'+wrong+'-input')
    field?.focus()
    field?.select()
    alert.current?.scrollIntoView({block:'nearest'})
  },[error,edit])
  const problemId=useId()
  const problem=error&&<div ref={alert} id={problemId} role="alert" className="form-error">{error}</div>
  if(back?.asking)return <div className="join-form asking-back" role="status">
    {linked?<h1>Waiting for the host</h1>:<ModalTitle>Waiting for the host</ModalTitle>}
    <p>The host can let you back in as <b>{back.name}</b>. You’ll keep your score and your place in the game.</p>
    <button type="button" className="secondary" onClick={giveUp}>Join with another name</button>
  </div>
  return <form ref={form} className="join-form" onInput={()=>{if(error||back)clearError()}} onSubmit={(event)=>{
    event.preventDefault()
    if(busy||code.length!==4||!name.trim())return
    if(resume?.player===name.trim())onSubmit({type:'resume',code,token:resume.token})
    else {
      const data={name:name.trim(),avatar:avatar??Math.floor(Math.random()*12),autoAvatar:avatar===null}
      onSubmit(hosting?{type:'playHere',...data}:{type:'join',code,...data})
    }
  }}>
    {linked?<h1>Join {edit?'a room':<>room <b>{code}</b><button type="button" className="icon" onClick={()=>editCode(true)} aria-label="Edit room code"><Pencil/></button></>}</h1>:
      <ModalTitle>{hosting?'Host and play':'Join a room'}</ModalTitle>}
    {linked&&!edit&&!back&&(!resume||alternate)&&<p className="invite-note" role="status">{!error&&hint||'Play from this phone. No app or account needed.'}</p>}
    {hosting?<p className="hosting-explainer">You’ll control the game and play here. Keep this screen private once you start.</p>:
      edit&&<div className="code-field">
        <label htmlFor="join-code">Room code</label>
        <div className="code-row">
          <input id="join-code" autoFocus={linked||!initialCode} className="code-input" onFocus={e=>e.currentTarget.select()}
            enterKeyHint={!name.trim()?'next':'go'}
            onKeyDown={event=>{
              if(event.key==='Enter'&&code.length===4&&!name.trim()&&!event.nativeEvent.isComposing){
                event.preventDefault()
                form.current?.querySelector<HTMLInputElement>('.name-input')?.focus()
              }
            }}
            autoCapitalize="characters" spellCheck={false} autoCorrect="off" autoComplete="off" placeholder="ABCD"
            value={code} onChange={e=>enter(e.target.value)} aria-invalid={wrong==='code'||undefined}
            aria-describedby={wrong==='code'&&problem?problemId:'code-help'}/>
          <ScanButton kind="room" busy={busy} accept={fillCode}/>
        </div>
        {!(wrong==='code'&&problem)&&<small id="code-help" className="code-help" role="status">
          {codeNote||hint||'4 letters, shown on the host’s screen'}
        </small>}
      </div>}
    {wrong==='code'&&!hosting&&edit&&problem}
    {resume&&!alternate?<div className="returning">
      <p>Your spot is saved on this device.</p>
      <button type="button" className="primary" disabled={busy}
        onClick={()=>onSubmit({type:'resume',code,token:resume.token})}>
        <RotateCcw/>Rejoin as {resume.player}
      </button>
      <button type="button" className="text-button" disabled={busy} onClick={()=>{clearError();setName('');switchPlayer(true)}}>Play as someone else</button>
      {wrong!=='code'&&problem}
    </div>:<>
    <Nickname name={name} busy={busy} other={!!resume} taken={resume?.player?[resume.player]:[]}
      change={value=>{if(error||back)clearError();setName(value)}} invalid={wrong==='name'}
      problem={wrong==='name'?problemId:undefined} autoFocus={alternate||!!initialCode&&!name&&!linked}/>
    {(wrong!=='code'||hosting)&&problem}
    {back&&<div className="come-back">
      <p><b>{back.name}</b> is in this room, but their phone is offline. Is that you?</p>
      <button type="button" className="secondary" disabled={busy} onClick={askBack}><RotateCcw/>Yes, let me back in</button>
    </div>}
    <IconPicker avatar={avatar} optional select={i=>select(avatar===i?null:i)}/>
    <button type="submit" className="primary" disabled={busy||code.length!==4||!name.trim()||resume?.player===name.trim()}>{busy?'Joining…':hosting?'Join as host':'Join game'}</button>
    {resume&&<button type="button" className="text-button" onClick={()=>{clearError();switchPlayer(false)}}>Back to {resume.player}’s spot</button>}
    </>}
    {hosting&&<a className="open-player" href={'/?join='+code} target="_blank" rel="noopener noreferrer">Join in a new tab<ExternalLink/></a>}
  </form>
}

