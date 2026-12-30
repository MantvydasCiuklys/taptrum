import {ModalTitle} from './Dialog'
import { useEffect, useRef, useState } from 'react'
import { Check, ExternalLink, Pencil, RotateCcw } from 'lucide-react'
import GettingStarted from './GettingStarted'
import { games,rulesFor,scoringFor,resultHeading } from './games'
import { GameArt,GameMeta } from './GameArt'
import type { Action,Game } from './protocol'
import { restore } from './preferences'
import { previousPlayer } from './seats'
import Avatar, {avatarNames} from './Avatar'

export function HowTo({game,players,best,options={},children}:{game?:Game;players?:number;best?:string;options?:import('./games').Variants;children?:React.ReactNode}){
  const {closeWords,accuracyOnly}=options
  if(game)return <>
    <ModalTitle aria-live="polite">{games[game].title}</ModalTitle>
    <GameArt key={game} id={game} priority animated/>
    <GameMeta id={game} players={players} best={best}/>
    {children}
    <h3>{closeWords?'Close words':'How to play'}</h3>
    <p>{rulesFor(game,options)}</p>
    {game==='imposter'&&closeWords===undefined&&<p className="variant-hint">Try <b>Two imposters</b> with six or more players, or <b>Close words</b> to give one player a slightly different word.</p>}
    <h3>{resultHeading(game)}</h3>
    <p>{scoringFor(game,accuracyOnly,options)}</p>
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

type JoinProps={initialCode:string;onSubmit:(a:Action)=>void;busy:boolean;error:string;clearError:()=>void;hosting?:boolean;linked?:boolean}

export function Join({initialCode,onSubmit,busy,error,clearError,hosting,linked}:JoinProps) {
  const [name,setName] = useState(()=>restore('name',''))
  const [code,setCode] = useState(initialCode)
  const [avatar,select] = useState<number|null>(()=>{
    const choice=restore<number|null>('avatar',null)
    return choice!==null&&Number.isInteger(choice)&&choice>=0&&choice<12?choice:null
  })
  const [edit,editCode]=useState(!linked||initialCode.length!==4)
  const [alternate,switchPlayer]=useState(false)
  const resume=hosting?undefined:previousPlayer(code)
  const alert=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(error)alert.current?.scrollIntoView({block:'nearest'})
  },[error])
  const problem=error&&<div ref={alert} role="alert" className="form-error">{error}</div>
  return <form className="join-form" onInput={()=>{if(error)clearError()}} onSubmit={(event)=>{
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
    {hosting?<p className="hosting-explainer">You’ll control the game and play here. Keep this screen private once you start.</p>:
      edit&&<label>Room code<input autoFocus={linked||!initialCode} className="code-input" onFocus={e=>e.currentTarget.select()} autoCapitalize="characters" autoComplete="off" placeholder="ABCD" value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,4))}/></label>}
    {resume&&!alternate?<div className="returning">
      <p>Your spot is saved on this device.</p>
      <button type="button" className="primary" disabled={busy}
        onClick={()=>onSubmit({type:'resume',code,token:resume.token})}>
        <RotateCcw/>Rejoin as {resume.player}
      </button>
      <button type="button" className="text-button" disabled={busy} onClick={()=>{clearError();setName('');switchPlayer(true)}}>Play as someone else</button>
      {problem}
    </div>:<>
    <label>{resume?'Join with another name':'Your name'}<input autoFocus={alternate||!!initialCode&&!name&&!linked} maxLength={16} placeholder="Enter your name" autoComplete="nickname" value={name} onChange={e=>setName(e.target.value)}/></label>
    {problem}
    <IconPicker avatar={avatar} optional select={i=>select(avatar===i?null:i)}/>
    <button type="submit" className="primary" disabled={busy||code.length!==4||!name.trim()||resume?.player===name.trim()}>{busy?'Joining…':hosting?'Join as host':'Join game'}</button>
    {resume&&<button type="button" className="text-button" onClick={()=>{clearError();switchPlayer(false)}}>Back to {resume.player}’s spot</button>}
    </>}
    {hosting&&<a className="open-player" href={'/?join='+code} target="_blank" rel="noopener noreferrer">Join in a new tab<ExternalLink/></a>}
  </form>
}

