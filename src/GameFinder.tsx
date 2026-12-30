import {useState} from 'react'
import {ArrowRight,ChevronRight,Clock3,RefreshCw,Users} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {GameArt} from './GameArt'
import {PlayerCount} from './FilterGames'
import {games} from './games'
import {gameLines} from './gameLines'
import {minutes,type Options} from './filters'
import {bestWith,moods,profiles,type Mood} from './gameProfiles'
import {recommendations} from './recommend'
import type {Game} from './protocol'

type Props={
  choices:Game[]
  current?:Game
  initial:Options
  played:Game[]
  family:boolean
  close:()=>void
  preview:(id:Game,size:number)=>void
}
export default function GameFinder({choices,current,initial,played,family,close,preview}:Props){
  const [size,setSize]=useState(initial.size||4)
  const [mood,setMood]=useState<Mood>('Anything')
  const [maxMinutes,setTime]=useState(initial.maxMinutes)
  const [seen,setSeen]=useState<Game[]>([])
  const times=[...new Set([0,5,10,15,maxMinutes])].sort((a,b)=>a-b)
  const pool=choices.filter(id=>id!==current)
  const {picks,available}=recommendations(pool,{...initial,size,maxMinutes},mood,played,seen)
  function refresh(){
    const next=[...seen,...picks]
    setSeen(available.every(id=>next.includes(id))?picks:next)
  }
  const matching=mood==='Anything'||picks.every(id=>profiles[id].mood===mood)
  return <Modal pinned className="pick-for-us" close={close}>
    <ModalTitle>Pick for us</ModalTitle>
    <div className="finder-group">
      <span>Group size</span>
      <PlayerCount size={size} change={n=>{setSize(n);setSeen([])}}/>
    </div>
    <fieldset>
      <legend>How much time?</legend>
      <div className="game-time">{times.map(t=><button key={t} aria-pressed={t===maxMinutes}
        onClick={()=>{setTime(t);setSeen([])}}>{t?t+' min':'Any'}</button>)}</div>
    </fieldset>
    <fieldset>
      <legend>What’s the mood?</legend>
      <div className="game-time finder-moods">{moods.map(m=><button key={m} aria-pressed={m===mood}
        onClick={()=>{setMood(m);setSeen([])}}>{m}</button>)}</div>
    </fieldset>
    <section aria-label="Recommendations">
      <div className="finder-group">
        <h3>Your picks</h3>
        {available.length>3&&<button className="finder-refresh" onClick={refresh}><RefreshCw/>New picks</button>}
      </div>
      <div className="finder-list" aria-live="polite">
        {picks.map(id=><button key={id} onClick={()=>preview(id,size)} aria-haspopup="dialog">
          <GameArt id={id}/>
          <span>
            <strong>{games[id].title}</strong>
            <span>{gameLines[id]}</span>
            <small><Users/>Best with {bestWith(id)}<Clock3/>{size&&games[id].seconds?minutes(id,size)+' min':games[id].duration}</small>
          </span>
          <ChevronRight/>
        </button>)}
        {!picks.length?<p>No matches in your time range. Try more time or adjust your filters.</p>:
          !matching&&<p>We included other moods that fit your group and time.</p>}
      </div>
      <p>{family?'Family games only. ':''}{initial.needs.length?'Your play filters apply. ':''}Times use standard settings.</p>
      {!picks.length&&<button className="secondary" onClick={close}>Back to games<ArrowRight/></button>}
    </section>
  </Modal>
}
