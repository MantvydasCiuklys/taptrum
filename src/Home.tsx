import {ModalTitle} from './Dialog'
import { useEffect, useRef, useState } from 'react'
import { Camera, Check, ExternalLink, Handshake, Keyboard, MessageCircle, Mic, Pencil, PencilLine, Pointer, RotateCcw, UsersRound, Volume2, type LucideIcon } from 'lucide-react'
import {asks,type Ask} from './filters'
import GettingStarted from './GettingStarted'
import {Rules} from './Rules'
import { games,scoringFor,resultHeading,type Variants } from './games'
import { GameArt,GameMeta } from './GameArt'
import type { Action,Game } from './protocol'
import { restore } from './preferences'
import { previousPlayer } from './seats'
import Avatar, {avatarNames} from './Avatar'

const askIcons:Record<Ask,LucideIcon>={'Play as a team':Handshake,'Solo turns':Mic,'Talk out loud':MessageCircle,
  'Sound on':Volume2,'Some typing':Keyboard,'About you':UsersRound,'Just tap':Pointer,'Drawing':PencilLine,'Use your camera':Camera}
function GameAsks({id}:{id:Game}){
  return <ul className="game-asks" aria-label="What to expect">{asks(id).map(ask=>{
    const Icon=askIcons[ask]
    return <li key={ask}><Icon/>{ask}</li>
  })}</ul>
}

type HowToProps={
  game?:Game;players?:number;short?:number;best?:string;children?:React.ReactNode
  accuracyOnly?:boolean;closeWords?:boolean;options?:Variants
}
export function HowTo({game,players,short,best,children,options={},accuracyOnly=options.accuracyOnly,closeWords=options.closeWords}:HowToProps){
  if(game)return <>
    <ModalTitle aria-live="polite">{games[game].title}</ModalTitle>
    <div className="game-sheet">
      <div>
        <GameArt key={game} id={game} priority animated/>
        <GameMeta id={game} players={players} short={short} best={best}/>
        {players!==undefined&&<GameAsks id={game}/>}
        {children}
      </div>
      <div>
        <h3>{closeWords?'Close words':'How to play'}</h3>
        <Rules game={game} closeWords={closeWords} options={options}/>
        {game==='imposter'&&closeWords===undefined&&<p className="variant-hint">Try <b>Two imposters</b> with six or more players, or <b>Close words</b> to give one player a slightly different word.</p>}
        <h3>{resultHeading(game)}</h3>
        <p>{scoringFor(game,accuracyOnly,options)}</p>
      </div>
    </div>
  </>
  return <>
    <ModalTitle>How to play</ModalTitle>
    <GettingStarted/>
  </>
}

export function IconPicker({avatar,select,optional=false}:{avatar:number|null;select:(i:number)=>void;optional?:boolean}){
  return <fieldset><legend>Pick an icon{optional&&<span className="optional-icon">Optional</span>}</legend>
    <div className="avatars">{avatarNames.map((label,i)=><button key={i} type="button" aria-label={label}
      aria-pressed={avatar===i} onClick={()=>select(i)}>
      <Avatar index={i}/>{avatar===i&&<Check size={14}/>}
    </button>)}</div>
  </fieldset>
}

// Someone wants a name that belongs to a player whose phone is gone.
export type Return={name:string;asking:boolean}
type JoinProps={initialCode:string;onSubmit:(a:Action)=>void;busy:boolean;error:string;clearError:()=>void;hosting?:boolean;linked?:boolean;
  back?:Return|null;askBack?:()=>void;giveUp?:()=>void}

export function Join({initialCode,onSubmit,busy,error,clearError,hosting,linked,back,askBack,giveUp}:JoinProps) {
  const [name,setName] = useState(()=>restore('name',''))
  const [code,setCode] = useState(initialCode)
  const [avatar,select] = useState<number|null>(()=>{
    const choice=restore<number|null>('avatar',null)
    return choice!==null&&Number.isInteger(choice)&&choice>=0&&choice<12?choice:null
  })
  const [digits,sawDigits]=useState(false)
  const [edit,editCode]=useState(!linked||initialCode.length!==4)
  const [alternate,switchPlayer]=useState(false)
  const resume=hosting?undefined:previousPlayer(code)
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
  const problem=error&&<div ref={alert} role="alert" className="form-error">{error}</div>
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
    {linked&&!edit&&!back&&!resume&&<p className="invite-note">Play from this phone. No app or account needed.</p>}
    {hosting?<p className="hosting-explainer">You’ll control the game and play here. Keep this screen private once you start.</p>:
      edit&&<label>Room code<input autoFocus={linked||!initialCode} className="code-input" onFocus={e=>e.currentTarget.select()} autoCapitalize="characters" autoComplete="off" placeholder="ABCD" value={code} onChange={e=>{sawDigits(/[0-9]/.test(e.target.value));setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,4))}} aria-invalid={wrong==='code'||undefined} aria-describedby="code-help"/>
        {!(wrong==='code'&&problem)&&<small id="code-help" className="code-help" role="status">{digits?'Room codes have letters only.':'4 letters, shown on the host’s screen'}</small>}</label>}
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
    <label>{resume?'Join with another name':'Your name'}<input className="name-input" aria-invalid={wrong==='name'||undefined} autoFocus={alternate||!!initialCode&&!name&&!linked} maxLength={16} placeholder="Enter your name" autoComplete="nickname" value={name} onChange={e=>setName(e.target.value)}/></label>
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

