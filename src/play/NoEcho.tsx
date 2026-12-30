import {Ban,CheckCircle2,EyeOff,Send,Waves,XCircle} from 'lucide-react'
import {useId} from 'react'
import {clueLimit,echoClue} from '../../shared/echo.mjs'
import {Face,type Props} from '../players'
import type {Room} from '../protocol'
import {Responses} from './Party'
import {Hint,Prompt} from './controls'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import './echo.css'

const crew=(room:Room,ids:string[])=>ids.flatMap(id=>room.players.find(p=>p.id===id)??[])
const names=(room:Room,ids:string[])=>crew(room,ids).map(p=>p.id===room.me?'you':p.name).join(' and ')||'the guesser'
const counted=(n:number,one:string)=>n+' '+one+(n===1?'':'s')

function Entry({room,busy,action,label,button,limit}:Props&{label:string;button:string;limit:number}){
  const [draft,edit]=useDraft(room)
  const help=useId()
  const raw=draft.trim()
  const {text,error}=raw&&room.stage==='write'&&room.word?echoClue(raw,room.word):{text:raw,error:undefined}
  const send=()=>{if(text&&!busy)action({type:'answer',round:room.round,value:text})}
  useLastCall(room,false,send)
  return <form className="echo-entry" onSubmit={e=>{e.preventDefault();send()}}>
    <input value={draft} maxLength={limit} aria-label={label} aria-invalid={!!error} aria-describedby={error?help:undefined}
      placeholder={label} autoComplete="off" enterKeyHint="send" autoCapitalize="off"
      onChange={e=>edit(e.target.value)}/>
    {error&&<p id={help} role="status">{error}</p>}
    <button className="primary" disabled={busy||!text}>{button}<Send/></button>
  </form>
}

function Writing(props:Props){
  const {room}=props
  const guessers=room.echo!.guessers
  const others=names(room,guessers)
  if(room.me==='host')return <>
    <div className="echo-guessers">{crew(room,guessers).map(p=><Face key={p.id} player={p}/>)}</div>
    <Prompt title={'Write one word to help '+others} caption="Everyone else"/>
    <p className="lead">Matching clues cancel out. Be helpful, but not obvious.</p>
    <Responses room={{...room,players:room.players.filter(p=>!guessers.includes(p.id))}}/>
  </>
  if(guessers.includes(room.me))return <>
    <EyeOff className="gallery-symbol"/>
    <Prompt title="You’re guessing" caption="No peeking"/>
    <p className="phone-help">Your friends each write a one-word clue. You’ll see the ones that don’t match.</p>
  </>
  return <>
    <Prompt title={room.word??''} caption="Secret word"/>
    {room.answer!==undefined?<Hint positive label={'Your clue: '+room.answer}/>:<>
      <p className="phone-help">Give {others} a one-word clue. If someone else writes it too, both vanish.</p>
      <Entry {...props} label="One-word clue" button="Send clue" limit={clueLimit}/>
    </>}
  </>
}

function Clues({room}:Pick<Props,'room'>){
  const {clues,lost}=room.echo!
  return <>
    <ul className="echo-clues" aria-label="Clues">{clues.map(({text,by})=>{
      const author=by?room.players.find(p=>p.id===by):undefined
      return <li key={text}><b>{text}</b>{author&&<Face player={author} small/>}</li>
    })}</ul>
    {lost>0&&room.phase==='play'&&<p className="echo-lost"><Waves/>{counted(lost,'clue')} matched and vanished</p>}
  </>
}

function Guessing(props:Props){
  const {room,action,busy}=props
  const {guessers,clues,echoed}=room.echo!
  const guesser=guessers.includes(room.me)
  const others=names(room,guessers)
  const title=!clues.length?'Every clue vanished!':guesser?'What’s the word?':room.word??'What’s the word?'
  return <>
    <Prompt title={title} caption={guesser?'Your turn':'Quiet, '+others+(guessers.length>1?' are':' is')+' guessing'}/>
    <Clues room={room}/>
    {guesser&&(room.answer!==undefined?<Hint positive label={room.answer===''?'You passed':'Your guess: '+room.answer}/>:<>
      <Entry {...props} label="Your guess" button="Guess" limit={40}/>
      <button className="text-button echo-pass" disabled={busy}
        onClick={()=>action({type:'answer',round:room.round,value:''})}><Ban/>Pass</button>
    </>)}
    {echoed&&<Hint label="Someone else wrote your clue, so it vanished."/>}
  </>
}

function Reveal({room}:Pick<Props,'room'>){
  const {guessers,echoes=[],solved=[]}=room.echo!
  return <>
    <Prompt title={room.word??''} caption="The word was"/>
    <div className="echo-verdicts">{crew(room,guessers).map(player=>{
      const right=solved.includes(player.id)
      const guess=room.answers?.[player.id]
      return <div key={player.id} className={right?'right':''}>
        <Face player={player} small me={room.me}/>
        <span>{right?<CheckCircle2 aria-label="Correct"/>:<XCircle aria-label="Not solved"/>}{guess||'No guess'}</span>
      </div>
    })}</div>
    <Clues room={room}/>
    {echoes.length>0&&<ul className="echo-clues gone" aria-label="Clues that vanished">{echoes.map(({text,by})=>
      <li key={text}><s>{text}</s><span>{names(room,by)}</span></li>)}</ul>}
  </>
}

export default function NoEcho(props:Props){
  const {room}=props
  if(!room.echo)return null
  return <section className="echo">
    {room.phase==='reveal'?<Reveal room={room}/>:room.stage==='write'?<Writing {...props}/>:<Guessing {...props}/>}
  </section>
}
