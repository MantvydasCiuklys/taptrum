import {useRef, useState} from 'react'
import {ArrowRight, Check, ChevronLeft, ChevronRight, FastForward, Images, ScanSearch, Send, SkipBack} from 'lucide-react'
import {LocalDrawing,Picture} from '../Drawing'
import {Modal,ModalTitle} from '../Dialog'
import {Face,type Props} from '../players'
import type {ChainEntry,Stroke} from '../protocol'
import {Responses} from './Responses'
import {Hint,Prompt} from './controls'
import {useDraft} from './useDraft'
import {returnSends} from './returnKey'
import {useLastCall} from './useLastCall'
import {useKeyboardEntry} from './useKeyboardEntry'
import {useDialogClock} from './TurnBoard'
import {StoryPrint} from './SketchPosters'
import './relay.css'

// A caption writer can try to recognize the artist. Only the writer's
// tab remembers the guess. It never receives the artist before the reveal.
const storage='taptrum-relay-guesses'
type Picks={key:string;byLeg:Record<number,string>}
let memory:Picks|undefined
function predictions(room:Props['room']):Picks{
  const key=[room.code,room.gameInstance,room.me].join('.')
  if(memory?.key===key)return memory
  try{
    const saved=JSON.parse(sessionStorage.getItem(storage)??'null')
    if(saved?.key===key&&saved.byLeg&&typeof saved.byLeg==='object')return saved
  }catch{}
  return {key,byLeg:{}}
}

function ArtistGuess({room,sent=false}:Pick<Props,'room'>&{sent?:boolean}){
  const clock=useDialogClock(room)
  const [open,show]=useState(false)
  const [pick,choose]=useState(()=>predictions(room).byLeg[room.round])
  const selected=room.players.find(p=>p.id===pick)
  function select(id:string){
    const before=predictions(room)
    const next=id===pick?'':id
    memory={...before,byLeg:{...before.byLeg,[room.round]:next}}
    try{sessionStorage.setItem(storage,JSON.stringify(memory))}catch{}
    choose(next)
    show(false)
  }
  const choices=<>
    <p>Just for fun. Only you’ll see your guess in the gallery.</p>
    <div className="relay-picks" role="group" aria-label="Guess the artist">
      {room.players.filter(p=>p.id!==room.me).map(p=>
        <button key={p.id} type="button" aria-pressed={p.id===pick} onClick={()=>select(p.id)}>
          <Face player={p} small/>{p.id===pick&&<Check/>}
        </button>)}
    </div>
  </>
  if(sent)return <section className="relay-predict"><h2>Who drew it?</h2>{choices}</section>
  return <>
    <button type="button" className="text-button relay-predict-open" aria-haspopup="dialog"
      onClick={()=>show(true)}><ScanSearch/>{selected?'Your guess · '+selected.name:'Who drew it? Make a guess'}</button>
    {open&&!room.pausedMs&&<Modal pinned close={()=>show(false)} className="relay-predict" tools={clock}>
      <ModalTitle>Who drew it?</ModalTitle>{choices}
    </Modal>}
  </>
}

function ArtistResult({room,step,chain}:{room:Props['room'];step:number;chain:ChainEntry[]}){
  const entry=chain[step]
  if(!entry?.leg||!entry.text||entry.id!==room.me)return null
  const id=predictions(room).byLeg[entry.leg]
  const artist=chain.slice(0,step).reverse().find(item=>item.strokes)?.id
  const actual=room.players.find(p=>p.id===artist)
  const guessed=room.players.find(p=>p.id===id)
  if(!actual||!guessed)return null
  return <p role="status" className={'relay-prediction'+(id===artist?' right':'')}>
    {id===artist?<><Check/>You recognized {actual.name}’s sketch!</>:
      <>You picked {guessed.name}. {actual.name} drew this one.</>}
  </p>
}

function RelayEntry({room,action,busy}:Props){
  const key=[room.code,room.me,room.gameInstance,room.round].join('.')
  const strokes=useRef<Stroke[]>([])
  const [ink,setInk]=useState(false)
  const [text,setText]=useDraft(room)
  const sketch=room.stage==='sketch'
  const answered=room.players.some(p=>p.id===room.me&&p.answered)
  const caption=useKeyboardEntry<HTMLTextAreaElement>(!sketch&&!answered)
  function send(){
    if(answered||busy)return
    if(sketch && strokes.current.length)action({type:'relay',round:room.round,strokes:strokes.current})
    else if(!sketch && text.trim())action({type:'answer',round:room.round,value:text.trim()})
  }
  useLastCall(room,answered,send)
  if(answered)return <>
    <Hint positive label={sketch?'Sketch sent':'Caption sent'}/>
    {room.guessArtist?<ArtistGuess room={room} sent/>:
      <p className="phone-help">Keep it a secret! Wait for everyone to finish.</p>}
  </>
  return <form className="relay-entry" onSubmit={e=>{e.preventDefault();send()}}>
    {sketch?<>
      <Prompt title={room.prompt} caption="Draw this scene"/>
      <LocalDrawing draftKey={key} disabled={busy||!!room.pausedMs} onChange={lines=>{
        strokes.current=lines
        setInk(lines.length>0)
      }}/>
    </>:<>
      {room.picture?.length?<><Prompt title="What’s happening here?"/><Picture strokes={room.picture}/></>:
        <><Prompt title={room.prompt} caption="No sketch arrived"/><p className="phone-help">Give this scene a twist for the next artist.</p></>}
      <textarea ref={caption} {...returnSends} rows={2} placeholder="Write a short caption" aria-label="Your caption" maxLength={80}
        value={text} onChange={e=>setText(e.target.value.replace(/\n+/g,' '))}/>
    </>}
    <button className="primary" disabled={busy||(sketch?!ink:!text.trim())}>
      Send {sketch?'sketch':'caption'}<Send/>
    </button>
    {room.guessArtist&&<ArtistGuess room={room}/>}
    {!room.practice&&<p>Unfinished work is sent just before time runs out.</p>}
  </form>
}

function Fragment({entry,room}:{entry:ChainEntry;room:Props['room']}){
  const player=room.players.find(p=>p.id===entry.id)
  return <article className={'fragment '+(entry.strokes?'picture':'caption')}>
    <div>{player?<Face player={player} small/>:<span>Original prompt</span>}</div>
    {entry.strokes?<Picture strokes={entry.strokes}/>:<h2>{entry.text}</h2>}
  </article>
}

function Gallery({room,action,busy}:Props){
  const host=room.practice?room.me!=='host':room.me==='host'||room.me===room.remote
  const index=room.chainIndex??0
  const chain=room.chain??[]
  const total=room.chainCount??0
  const step=Math.min(chain.length-1,room.chainStep??0)
  const show=(index:number,step=0)=>action({type:'showChain',index,step})
  const length=room.chainLength??chain.length
  const hasNext=step+1<length
  const last=index===total-1
  const heading=hasNext?(!chain[step+1]?'Reveal next':chain[step+1]?.strokes?'Show sketch':'Show caption'):last?'Start over':'Next story'
  if(!chain.length)return <Prompt title="No stories to show"/>
  return <section className="relay-gallery">
    <div className="gallery-frame" key={index+'-'+step}>
      {step>0&&<Fragment entry={chain[step-1]} room={room}/>}
      {step>0&&<ArrowRight className="arrow"/>}
      <Fragment entry={chain[step]} room={room}/>
    </div>
    <ArtistResult room={room} step={step} chain={chain}/>
    {host&&<div className="page-gallery">
      <button className="icon" title="Previous story" aria-label="Previous story" disabled={busy||!index} onClick={()=>show(index-1)}><SkipBack/></button>
      <button className="icon" title="Previous step" aria-label="Previous step" disabled={busy||step<1} onClick={()=>show(index,step-1)}><ChevronLeft/></button>
      <span>{step+1} / {length}</span>
      <button className="primary" disabled={busy} onClick={()=>hasNext?show(index,step+1):show(last?0:index+1)}>{heading}<ChevronRight/></button>
      <button className="icon" title="Skip to next story" aria-label="Skip to next story" disabled={busy||last} onClick={()=>show(index+1)}><FastForward/></button>
    </div>}
    {!room.practice&&<StoryPrint room={room} action={action} busy={busy}/>}
  </section>
}

export default function Relay(props:Props){
  const {room}=props
  if(room.phase==='reveal')return <Gallery {...props}/>
  if(room.me!=='host')return <RelayEntry {...props}/>
  const sketch=room.stage==='sketch'
  return <>
    <Images className="gallery-symbol"/>
    <Prompt title={sketch?'Draw the scene on your phone':'Write a caption on your phone'} caption={sketch?'Sketch':'Caption'}/>
    <p className="lead">{room.round===room.total?'The gallery opens when everyone has sent their work.':'Keep your screen hidden. Your work goes to the next player.'}</p>
    <Responses room={room}/>
  </>
}
