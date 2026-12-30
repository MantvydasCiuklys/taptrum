import {Ban,CheckCircle2,EyeOff,LifeBuoy,Send,Waves,XCircle} from 'lucide-react'
import {useId,useState} from 'react'
import {clueLimit,echoClue} from '../../shared/echo.mjs'
import {Face,type Props} from '../players'
import type {Room} from '../protocol'
import {Responses} from './Party'
import {Hint,Prompt} from './controls'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import {useDisplayPages} from './useDisplayPages'
import {PrivatePick,PickResult,ranges,type Prediction} from './PrivatePick'
import './echo.css'

const crew=(room:Room,ids:string[])=>ids.flatMap(id=>room.players.find(p=>p.id===id)??[])
const list=new Intl.ListFormat('en')
const names=(room:Room,ids:string[])=>list.format(crew(room,ids).map(p=>p.id===room.me?'you':p.name))||'the guesser'
const counted=(n:number,one:string)=>n+' '+one+(n===1?'':'s')

function Entry({room,busy,action,label,button,limit}:Props&{label:string;button:string;limit:number}){
  const [draft,edit]=useDraft(room)
  const help=useId()
  const raw=draft.trim()
  const {text,error}=raw&&room.stage==='write'&&room.word?echoClue(raw,room.word,room.echo?.also):{text:raw,error:undefined}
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

const matchOptions=[{low:0,high:0,label:'Just me'},{low:1,high:1,label:'A match'}]
function Writing(props:Props&{pick?:Prediction;choose:(pick?:Prediction)=>void}){
  const {room}=props
  const guessers=room.echo!.guessers
  const players=room.players.filter(p=>!p.left||p.answered)
  const writers=players.filter(p=>!guessers.includes(p.id))
  const active=players.filter(p=>guessers.includes(p.id))
  const others=names(room,active.map(p=>p.id))
  if(room.me==='host')return <>
    <div className="echo-guessers">{active.map(p=><Face key={p.id} player={p}/>)}</div>
    <Prompt title={'Write one word to help '+others} caption="Everyone else"/>
    <p className="lead">Matching clues cancel out. Try a less obvious connection.</p>
    <Responses room={{...room,players:writers}}/>
  </>
  const guessing=guessers.includes(room.me)
  const waiting=<>
    {guessing&&<p className="echo-progress" role="status">{writers.filter(p=>p.answered).length} of {writers.length} clues in</p>}
    {!room.practice&&<PrivatePick prompt={guessing?'How many clues will survive?':'Did anyone else write your clue?'}
      options={guessing?ranges(writers.length):matchOptions} pick={props.pick} choose={props.choose}/>}
  </>
  if(guessing)return <>
    <EyeOff className="gallery-symbol"/>
    <Prompt title="You’re guessing" caption="No peeking"/>
    <p className="phone-help">Matching clues vanish. Use the rest to guess one word.</p>
    {waiting}
  </>
  return <>
    <Prompt title={room.word??''} caption="Secret word"/>
    {room.answer!==undefined?<><Hint positive label="Clue sent"/>
      <p className="phone-help">“{room.answer}” · Stay quiet while {others} {active.length>1?'guess':'guesses'}.</p>{waiting}</>:<>
      <p className="phone-help">Give {others} a one-word clue. If someone else writes it too, both vanish.</p>
      <Entry {...props} label="One-word clue" button="Send clue" limit={clueLimit}/>
    </>}
  </>
}

function Clues({room}:Pick<Props,'room'>){
  const {clues,echoes=[],lost,rescue}=room.echo!
  const items=[...clues,...echoes]
  const {visible,index,pages}=useDisplayPages(room,items,room.phase==='reveal'?room.tvDistance?4:6:12)
  return <>
    {rescue&&<aside className="echo-rescue">
      <span><LifeBuoy/>Rescue clue</span>
      <b>{rescue.hint}</b>
      <strong>{rescue.lengths.length>1&&rescue.lengths.length+' words · '}{rescue.lengths.join(' + ')} letters</strong>
      <small>300 per correct guess · No writer points</small>
    </aside>}
    {visible.length>0&&<ul className="echo-clues" aria-label="Clues">{visible.map(({text,by})=>{
      if(Array.isArray(by))return <li key={text} className="gone"><s>{text}</s><span>{names(room,by)}</span></li>
      const author=by?room.players.find(p=>p.id===by):undefined
      return <li key={text} className={text.length>16?'wide':text.length>12?'long':''}>
        <b>{text}</b>{author&&<Face player={author} small/>}
      </li>
    })}</ul>}
    {pages>1&&<p className="score-index">Clues · {index+1} / {pages}</p>}
    {lost>0&&room.phase==='play'&&<p className="echo-lost"><Waves/>{counted(lost,'clue')} matched and vanished</p>}
  </>
}

function Guessing(props:Props){
  const {room,action,busy}=props
  const {guessers,clues,echoed,rescue}=room.echo!
  const guesser=guessers.includes(room.me)
  const active=crew(room,guessers).filter(p=>!p.left||p.answered)
  const others=names(room,active.map(p=>p.id))
  const title=rescue?'Every clue vanished!':guesser?'What’s the word?':room.word??'What’s the word?'
  return <>
    <Prompt title={title} caption={guesser?'Your turn':'Quiet, '+others+(active.length>1?' are':' is')+' guessing'}/>
    <Clues room={room}/>
    {guesser&&(room.answer!==undefined?<><Hint positive label={room.answer===''?'You passed':'Guess sent'}/>
      {room.answer!==''&&<p className="phone-help">“{room.answer}”</p>}</>:<>
      {!clues.length&&!rescue&&<p className="phone-help">Take a wild guess or pass.</p>}
      <Entry {...props} label="Your guess" button="Guess" limit={40}/>
      <button className="text-button echo-pass" disabled={busy}
        onClick={()=>action({type:'answer',round:room.round,value:''})}><Ban/>Pass</button>
    </>)}
    {echoed&&!rescue&&<Hint label="Someone else wrote your clue, so it vanished."/>}
  </>
}

function Reveal({room,pick}:Pick<Props,'room'>&{pick?:Prediction}){
  const {guessers,solved=[]}=room.echo!
  const guessing=guessers.includes(room.me)
  const {clues,echoed}=room.echo!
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
    {pick&&<PickResult pick={pick} actual={guessing?clues.length:Number(!!echoed)}>
      {guessing?counted(clues.length,'clue')+' survived.':echoed?'Your clue matched.':'Your clue made it through.'}
    </PickResult>}
    <Clues room={room}/>
  </>
}

export default function NoEcho(props:Props){
  const {room}=props
  const [pick,choose]=useState<Prediction>()
  if(!room.echo)return null
  return <section className="echo">
    {room.phase==='reveal'?<Reveal room={room} pick={pick}/>:room.stage==='write'?
      <Writing {...props} pick={pick} choose={choose}/>:<Guessing {...props}/>}
  </section>
}
