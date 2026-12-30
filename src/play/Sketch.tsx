import {useEffect,useState} from 'react'
import {rememberCard} from '../preferences'
import Poster from './Poster'
import {Permit} from './SketchPosters'
import {makeDrawing} from './sketchPrint'
import type {Socket} from 'socket.io-client'
import {type Props} from '../players'
import Drawing,{LocalDrawing,Picture} from '../Drawing'
import type {Stroke} from '../protocol'
import Avatar from '../Avatar'
import {GuessForm,Prompt} from './controls'
import {secondsFor} from '../../shared/timing.mjs'
import {sketchTips} from '../../shared/sketchTips.mjs'
import {Check,ChevronDown,Lightbulb,PencilLine,Trophy} from 'lucide-react'
import './wordPicker.css'

function Tips({room,busy,action}:Props){
  const {artistTip,sentTip}=room
  if(room.me===room.drawer)return <p className={'artist-hint'+(artistTip?' artist-tip':'')} role="status">
    {artistTip?<><Lightbulb/>Tip · {sketchTips[artistTip.index]}{artistTip.count>1&&' × '+artistTip.count}</>:'No letters or numbers.'}
  </p>
  if(room.practice||room.me==='host'||!room.players.some(p=>p.id===room.me&&p.answered))return null
  if(sentTip!==undefined)return <p className="artist-tip" role="status"><Check/>Tip sent · {sketchTips[sentTip]}</p>
  if(!room.players.some(p=>p.id!==room.drawer&&!p.left&&p.connected&&!p.answered))return null
  return <section className="sketch-tips" aria-label="Optional tip for the artist">
    <p>Help the artist. Pick one private tip.</p>
    <div>{sketchTips.map((tip,index)=>
      <button type="button" className="secondary" key={tip} disabled={busy}
        onClick={()=>action({type:'sketchTip',round:room.round,index})}>{tip}</button>)}</div>
  </section>
}

function Solvers({room,ids}:{room:Props['room'];ids:string[]}){
  const players=ids.map(id=>room.players.find(p=>p.id===id)!)
  const [first,...rest]=players
  const rank=ids.indexOf(room.me)+1
  const list=<ol className="sketch-solvers" start={2}>
    {rest.map((p,i)=><li key={p.id} className={p.id===room.me?'mine':''}>
      <span>{i+2}</span><Avatar index={p.avatar} size={29}/><strong>{p.name}</strong>
    </li>)}
  </ol>
  return <section className="sketch-result" aria-label="Correct guesses in order">
    <h3><Trophy/>First to solve</h3>
    <div><Avatar index={first.avatar} size={34}/><strong>{first.name}</strong></div>
    {room.me==='host'?list:<details>
      <summary>{rank>1?'You were #'+rank+' of '+ids.length:'See all '+ids.length+' solvers'}<ChevronDown/></summary>
      {list}
    </details>}
  </section>
}

export default function Sketch(props:Props & {socket?:Socket;onPracticeDraw?:(picture:Stroke[])=>void}){
  const {room,socket}=props
  const artist=room.players.find(p=>p.id===room.drawer)!
  const [canvas,finish]=useState<HTMLCanvasElement|null>(null)
  const isArtist=room.drawer===room.me
  const isHost=room.me==='host'
  const artistName=room.practice&&artist.id==='you'?'The artist':artist.name
  const reveal=room.phase==='reveal'
  const id=reveal&&!isHost&&!room.hosting&&!room.practice&&!room.display?room.drawCard:undefined
  const key=room.gameInstance+'.'+room.round
  useEffect(()=>{
    if(id==null)return
    // A hidden phone might miss the entire reveal. Stop listening when
    // this round unmounts and deduplicate replays of the same state.
    const record=()=>{
      if(document.hidden)return
      document.removeEventListener('visibilitychange',record)
      rememberCard('draw',id,key)
    }
    if(!document.hidden)return record()
    document.addEventListener('visibilitychange',record)
    return ()=>document.removeEventListener('visibilitychange',record)
  },[id,key])

  if(room.stage==='chooseWord'){
    // The active clock measures picking time. Preview the drawing clock.
    const seconds=secondsFor('draw',room.pace)
    return <section className="sketch-picker">
      <Prompt title={isArtist?'What will you draw?':artistName+' is choosing a word'} caption={isArtist?'Your turn':'Get ready'}/>
      {isArtist?<><p>{room.practice?'Try a word at your own pace.':'Pick a word, then draw for '+seconds+'s.'}</p>
        <div className="sketch-words">{room.drawWords?.map((word,index)=><button className="secondary" key={word} disabled={props.busy}
          onClick={()=>props.action({type:'chooseWord',round:room.round,index})}>
          <PencilLine/><span>{word}</span>
        </button>)}</div>
        {!room.practice&&<p className="sketch-random">No pick? We’ll choose for you.</p>}
      </>:<p>When the sketch appears, you’ll have {seconds}s to guess. Keep trying on your phone until you get it.</p>}
    </section>
  }
  if(reveal&&!room.word)return <Prompt title="Turn skipped" caption="The round ended before a word was picked"/>

  // Afterwards, the order people got it in matters more than the last misses.
  const latest=room.guesses?.slice(isHost?-6:-3).reverse()??[]
  const solvers=room.guesses?.filter(g=>g.correct)??[]
  const shown=reveal&&solvers.length?solvers:latest
  const crowd=reveal&&solvers.length>3

  return <>
    <h1 className="draw-title">{reveal?<>The word was <b>{room.word}</b></>:isArtist?<>Draw <b data-word>{room.word}</b></>:artistName+' is drawing'}</h1>
    <div className="draw-grid">
      {socket?<Drawing socket={socket} canDraw={isArtist} active={!reveal&&!room.pausedMs} position={room.position} finished={reveal?finish:undefined}/>:
        room.practice&&isArtist&&props.onPracticeDraw?<LocalDrawing draftKey="DEMO.you.sketch" disabled={false} onChange={props.onPracticeDraw}/>:
        <Picture strokes={room.picture??[]}/>}
      <div className="guess-side">
        {!isArtist&&!isHost&&!reveal&&<GuessForm {...props}/>}
        {!reveal&&<Tips {...props}/>}
        {crowd?<Solvers room={room} ids={solvers.map(g=>g.id)}/>:<>
        {isHost&&<h3>{room.phase==='reveal'?'Guesses':'Live guesses'}</h3>}
        <div className="guesses" aria-live="polite">
          {!room.guesses?.length&&isHost&&<p>{reveal?'No guesses this round.':'Waiting for guesses…'}</p>}
          {shown.map((g,i)=>{
            const player=room.players.find(p=>p.id===g.id)!
            return <div key={i}><Avatar index={player.avatar} size={29}/><span><strong>{player.name}</strong> {g.correct?<b className="correct-guess">{reveal?i===0?'got it first!':'got it':'got it!'}</b>:<span>{g.text||'tried a guess'}</span>}</span></div>
          })}
        </div></>}
        {reveal&&canvas&&(isArtist||room.posterOK)&&<div className="drawing-poster">
          <Poster name={'Taptrum-Sketch-It-'+room.round} describe={'Sketch It · Round '+room.round}
            create={()=>makeDrawing(canvas,room.round)} personal/>
          {isArtist&&<Permit {...props}/>}
          {isArtist&&room.cameoOK!==undefined&&<label className="poster-permit">
            <input type="checkbox" checked={room.cameoOK} disabled={props.busy}
              onChange={event=>props.action({type:'cameo',allow:event.target.checked})}/>
            <span>Use this drawing in Dub the Scene
              <small>It can appear once in this room.</small>
            </span>
          </label>}
        </div>}
      </div>
    </div>
  </>
}
