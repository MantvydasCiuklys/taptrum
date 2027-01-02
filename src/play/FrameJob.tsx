import {useRef,useState} from 'react'
import {Brush,Check,Images,Send} from 'lucide-react'
import {LocalDrawing,Picture} from '../Drawing'
import {Face,type Props} from '../players'
import type {Stroke} from '../protocol'
import {Labels} from './Curio'
import {Responses} from './Party'
import {Hint,Prompt} from './controls'
import {useDraft} from './useDraft'
import {returnSends} from './returnKey'
import {useLastCall} from './useLastCall'
import {useKeyboardEntry} from './useKeyboardEntry'
import {PrivatePick,PickResult,ranges,type Prediction} from './PrivatePick'
import './relay.css'
import './frame.css'

const titleLimit=60

function DrawTitle({room,action,busy}:Props){
  const strokes=useRef<Stroke[]>([])
  const [ink,setInk]=useState(false)
  const sent=room.answer!==undefined
  function send(){
    if(!sent&&!busy&&strokes.current.length)action({type:'sketch',round:room.round,strokes:strokes.current})
  }
  useLastCall(room,sent,send)
  if(sent)return <>
    <Hint positive label="Drawing sent"/>
    <p className="phone-help">Next, you’ll invent titles for other people’s drawings.</p>
  </>
  return <form className="relay-entry" onSubmit={e=>{e.preventDefault();send()}}>
    <Prompt title={room.prompt} caption="Draw this title"/>
    <LocalDrawing draftKey={[room.code,room.me,room.gameInstance,room.round].join('.')} disabled={busy||!!room.pausedMs}
      onChange={lines=>{
        strokes.current=lines
        setInk(lines.length>0)
      }}/>
    <button className="primary" disabled={busy||!ink}>Send drawing<Send/></button>
    {!room.practice&&<p>No words or letters. Unfinished drawings are sent just before time runs out.</p>}
  </form>
}

function WriteTitles({room,action,busy}:Props){
  const [draft,edit]=useDraft(room)
  const {strokes,step=1,count=1}=room.frame??{}
  const title=useKeyboardEntry<HTMLTextAreaElement>(!!strokes)
  const text=draft.trim()
  function send(){
    if(!strokes||busy||!text)return
    action({type:'answer',round:room.round,value:text})
  }
  useLastCall(room,!strokes,send)
  if(!strokes)return room.answer===undefined?<><Hint label="Others are inventing titles."/>
    <p className="phone-help">You’ll vote for the real title when the gallery opens.</p></>:<>
    <Hint positive label="Titles sent"/>
    <p className="phone-help">Keep them secret. The gallery opens next.</p>
  </>
  return <form className="relay-entry frame-entry" onSubmit={e=>{e.preventDefault();send()}}>
    <Prompt title="Invent a title people will believe" caption={'Drawing '+step+' of '+count}/>
    <Picture strokes={strokes}/>
    <textarea ref={title} {...returnSends} rows={2} maxLength={titleLimit} autoComplete="off" value={draft} aria-label="Your fake title"
      placeholder="A penguin learning to fly" onChange={e=>edit(e.target.value.replace(/[\r\n]+/g,' '))}/>
    <button className="primary" disabled={busy||!text}>{step===count?'Send title':'Send and see the next one'}<Send/></button>
  </form>
}

function Studio({room}:Pick<Props,'room'>){
  const drawing=room.stage==='sketch'
  return <>
    {drawing?<Brush className="gallery-symbol"/>:<Images className="gallery-symbol"/>}
    <Prompt title={drawing?'Draw your title on your phone':'Invent fake titles on your phone'}
      caption={drawing?'Everyone draws':'Everyone bluffs'}/>
    <p className="lead">{drawing?'Hide your screen. Nobody should see your title.':
      'Make each one sound like the real title. Every vote for yours earns 250 points.'}</p>
    <Responses room={room}/>
  </>
}

function Exhibit(props:Props){
  const {room}=props
  const [pick,choose]=useState<Prediction>()
  const strokes=room.frame?.strokes
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const artist=room.players.find(p=>p.id===room.frame?.artist)
  const mine=!host&&artist?.id===room.me
  const voted=!host&&room.answer!==undefined
  const votes=Object.values(room.answers??{})
  const right=votes.filter(vote=>vote===room.correct).length
  const voters=room.players.filter(p=>p.id!==artist?.id&&(!p.left||p.answered))
  const status=mine?'Your drawing is on show. No hints!':voted?'Vote locked in':
    host?'Which title was the artist given? Vote on your phone.':'Tap the title you think is real.'
  return <section className={'frame-show'+(reveal?' revealed':'')}>
    <figure>
      <div className="gilded">{strokes&&<Picture strokes={strokes}/>}</div>
      {artist&&<figcaption><Face player={artist} small/>
        {reveal&&<span>{right?right+(right===1?' person':' people')+' spotted it':votes.length?'Fooled everyone':'No votes'}</span>}
      </figcaption>}
    </figure>
    <div className="curio frame-titles">
      <header>
        <h1>{reveal?room.choices?.[room.correct??0]:'Spot the real title'}</h1>
        <p role="status" className={voted&&!reveal?'curio-locked':''}>
          {reveal?'The real title':<>{voted&&<Check/>}{status}</>}
        </p>
      </header>
      {mine&&!room.practice&&(!reveal?
        <PrivatePick prompt="How many will spot your real title?" options={ranges(voters.length)} pick={pick} choose={choose}/>:
        pick&&<PickResult pick={pick} actual={right}>{right} found the real title.</PickResult>)}
      <Labels {...props} noun="title" locked={mine}/>
    </div>
  </section>
}

export default function FrameJob(props:Props){
  const {room}=props
  if(room.stage==='vote')return <Exhibit {...props}/>
  if(room.phase==='reveal')return <Prompt title="No drawings arrived" caption="An empty gallery"/>
  if(room.me==='host')return <Studio room={room}/>
  return room.stage==='sketch'?<DrawTitle {...props}/>:
    // Each drawing starts with an empty box, even if a reply was lost.
    <WriteTitles key={room.frame?.step} {...props}/>
}
