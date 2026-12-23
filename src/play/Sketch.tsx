import {useEffect,useState} from 'react'
import {rememberCard} from '../preferences'
import Poster from './Poster'
import {Permit} from './SketchPosters'
import {makeDrawing} from './sketchPrint'
import type {Socket} from 'socket.io-client'
import {type Props} from '../players'
import Drawing,{Picture} from '../Drawing'
import Avatar from '../Avatar'
import {GuessForm} from './controls'

export default function Sketch(props:Props & {socket?:Socket}){
  const {room,socket}=props
  const artist=room.players.find(p=>p.id===room.drawer)!
  const [canvas,finish]=useState<HTMLCanvasElement|null>(null)
  const isArtist=room.drawer===room.me
  const isHost=room.me==='host'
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

  // Afterwards, the order people got it in matters more than the last misses.
  const latest=room.guesses?.slice(isHost?-6:-3).reverse()??[]
  const solvers=room.guesses?.filter(g=>g.correct)??[]
  const shown=reveal&&solvers.length?solvers:latest

  return <>
    <h1 className="draw-title">{reveal?<>The word was <b>{room.word}</b></>:isArtist?<>Draw <b data-word>{room.word}</b></>:artist.name+' is drawing'}</h1>
    <div className="draw-grid">
      {socket?<Drawing socket={socket} canDraw={isArtist} active={!reveal&&!room.pausedMs} position={room.position} finished={reveal?finish:undefined}/>:<Picture strokes={room.picture??[]}/>}
      <div className="guess-side">
        {!isArtist&&!isHost&&!reveal&&<GuessForm {...props}/>}
        {isArtist&&!reveal&&<p className="artist-hint">No letters or numbers.</p>}
        {isHost&&<h3>{room.phase==='reveal'?'Guesses':'Live guesses'}</h3>}
        <div className="guesses" aria-live="polite">
          {!room.guesses?.length&&isHost&&<p>{reveal?'No guesses this round.':'Waiting for guesses…'}</p>}
          {shown.map((g,i)=>{
            const player=room.players.find(p=>p.id===g.id)!
            return <div key={i}><Avatar index={player.avatar} size={29}/><span><strong>{player.name}</strong> {g.correct?<b className="correct-guess">{reveal?i===0?'got it first!':'got it':'got it!'}</b>:<span>{g.text}</span>}</span></div>
          })}
        </div>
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
