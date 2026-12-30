import {useState} from 'react'
import {ArrowRight,ChevronRight,Clock3,ListOrdered,RefreshCw,Sparkles} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {GameArt} from './GameArt'
import {PlayerCount} from './FilterGames'
import {Picker} from './Picker'
import {PlanPreview} from './LineupSharing'
import {durationText,lengthOf} from './lineups'
import {games} from './games'
import {gameInfo} from './gameInfo'
import {minutes,type Options} from './filters'
import {moods,profiles,type Mood} from './gameProfiles'
import {recommendations} from './recommend'
import type {LaunchOptions} from './discovery'
import type {Game} from './protocol'

type Props={
  choices:Game[]
  current?:Game
  initial:Options
  played:Game[]
  family:boolean
  busy:boolean
  launch?:(id:Game,options:LaunchOptions)=>void
  close:()=>void
  preview:(id:Game,size:number)=>void
}
export default function GameFinder({choices,current,initial,played,family,busy,launch,close,preview}:Props){
  const [size,setSize]=useState(initial.size||4)
  const [mood,setMood]=useState<Mood>('Anything')
  const [maxMinutes,setTime]=useState(initial.maxMinutes)
  const [seen,setSeen]=useState<Game[]>([])
  const [planning,plan]=useState(false)
  const times=[...new Set([0,5,10,15,initial.maxMinutes])].sort((a,b)=>a-b)
  const pool=choices.filter(id=>id!==current)
  const {picks,available}=recommendations(pool,{...initial,size,maxMinutes},mood,played,seen)
  function refresh(){
    const next=[...seen,...picks]
    setSeen(available.every(id=>next.includes(id))?picks:next)
  }
  const matching=mood==='Anything'||picks.every(id=>profiles[id].mood===mood)
  function changeMood(next:Mood){setMood(next);setSeen([])}
  return <Modal pinned className="pick-for-us" close={close}>
    <ModalTitle>Pick for us</ModalTitle>
    <div className="finder-controls">
      <div>
        <span>Group size</span>
        <PlayerCount size={size} change={n=>{setSize(n);setSeen([])}}/>
      </div>
      <div>
        <span>Time per game</span>
        <Picker className="finder-length" label="Time per game" icon={<Clock3/>} value={maxMinutes}
          options={times.map(t=>({value:t,label:t?'Up to '+t+' min':'Any length'}))}
          onChange={next=>{setTime(next);setSeen([])}}/>
      </div>
    </div>
    <fieldset className="finder-mood-buttons">
      <legend>What’s the mood?</legend>
      <div className="game-time finder-moods">{moods.map(m=><button key={m} aria-pressed={m===mood}
        onClick={()=>changeMood(m)}>{m}</button>)}</div>
    </fieldset>
    <Picker className="finder-mood" label="What’s the mood?" icon={<Sparkles/>} value={mood}
      caption={mood==='Anything'?'Any mood':mood}
      options={moods.map(value=>({value,label:value}))} onChange={changeMood}/>
    <section aria-label="Recommendations">
      <div className="finder-group">
        <h3>Your picks</h3>
        {available.length>3&&<button className="finder-refresh" onClick={refresh}><RefreshCw/>New picks</button>}
      </div>
      <div className="finder-list" aria-live="polite">
        {picks.map(id=><button key={id} onClick={()=>preview(id,size)} aria-haspopup="dialog">
          <GameArt id={id} size="thumb"/>
          <span>
            <strong>{games[id].title}</strong>
            <small>{durationText(minutes(id,size))}</small>
            <span>{gameInfo[id].line}</span>
          </span>
          <ChevronRight/>
        </button>)}
        {!picks.length?<p>No matches yet. Try more time or adjust your filters.</p>:
          !matching&&<p>We included other moods that fit your group and time.</p>}
      </div>
      {launch&&picks.length>1&&<button className="finder-plan" aria-haspopup="dialog" onClick={()=>plan(true)}>
        <ListOrdered/>Use this lineup <small>{durationText(lengthOf(picks,size),'~')}</small><ArrowRight/>
      </button>}
      {(family||initial.needs.length>0)&&<p>{family?'Family games only. ':''}{initial.needs.length?'Your play filters apply.':''}</p>}
      {!picks.length&&<button className="secondary" onClick={close}>Back to games<ArrowRight/></button>}
    </section>
    {planning&&launch&&<PlanPreview initial={picks} players={size} family={family}
      busy={busy} launch={launch} close={()=>plan(false)}/>}
  </Modal>
}
