import {useState} from 'react'
import {ArrowRight,ChevronRight,Clock3,ListOrdered,RefreshCw,Shuffle,Sparkles} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {GameArt} from './GameArt'
import {PlayerCount} from './FilterGames'
import {Picker} from './Picker'
import {PlanPreview} from './LineupSharing'
import {durationText,lengthOf} from './lineups'
import {games} from './games'
import {gameInfo} from './gameInfo'
import {fits,minutes,type Options} from './filters'
import {moods,profiles,type Mood} from './gameProfiles'
import {recommendations} from './recommend'
import {presetLabel,type LaunchOptions} from './discovery'
import type {Preset} from './lineupLink'
import type {Game} from './protocol'

type Props={
  choices:Game[]
  wanted:Game[]
  scope?:{label:string;ids:Game[];preset:(id:Game)=>Preset|undefined}
  current?:Game
  initial:Options
  played:Game[]
  family:boolean
  busy:boolean
  launch?:(id:Game,options:LaunchOptions)=>void
  close:()=>void
  preview:(id:Game,size:number,options?:Preset)=>void
}
type Draft={size:number;mood:Mood;maxMinutes:number;broadened:boolean;kept:Game[];seen:Game[]}

// Only the current library view keeps a draft, never a device or a room.
// Reopening rechecks the games against the current pool and room skips.
export default function GameFinder({open,...props}:Props&{open:boolean}){
  const [draft,save]=useState<Draft>()
  return open?<FinderDialog {...props} draft={draft} save={save}/>:null
}

function FinderDialog({choices,scope,wanted,current,initial,played,family,busy,launch,close,preview,draft,save}:Props&{
  draft?:Draft;save:(next:Draft)=>void
}){
  const [size,setSize]=useState(draft?.size??(initial.size||(scope?0:4)))
  const [mood,setMood]=useState<Mood>(draft?.mood??'Anything')
  const [maxMinutes,setTime]=useState(draft?.maxMinutes??initial.maxMinutes)
  const [broadened,widen]=useState(draft?.broadened??false)
  // New votes should influence the next shuffle without moving a button
  // under someone's finger. Skips and availability still apply immediately.
  const fresh=()=>({wanted,kept:[] as Game[],seen:[] as Game[]})
  const [draw,replace]=useState(()=>({wanted,kept:draft?.kept??[],seen:draft?.seen??[]}))
  const [planning,plan]=useState(false)
  const times=[...new Set([0,5,10,15,initial.maxMinutes,maxMinutes])].sort((a,b)=>a-b)
  const selected=broadened?undefined:scope
  const pool=choices.filter(id=>id!==current&&(!selected||selected.ids.includes(id)))
  const filters={...initial,size,maxMinutes}
  const {picks,available}=recommendations(pool,filters,mood,played,draw.seen,draw)
  const alternatives=available.length>picks.length
  const slower=!picks.length&&maxMinutes?pool.filter(id=>fits(id,{...filters,maxMinutes:0})):[]
  const shortest=Math.min(...slower.map(id=>minutes(id,size)))
  const adjustTime=(value:number)=>{setTime(value);replace(fresh())}
  function refresh(swap?:Game){
    const history=[...draw.seen.filter(id=>!picks.includes(id)),...picks]
    const seen=available.every(id=>history.includes(id))?picks:history
    if(!swap)return replace({wanted,seen,kept:[]})
    const kept=picks.filter(id=>id!==swap)
    const next=recommendations(available,filters,mood,played,seen,{wanted,kept}).picks.at(-1)
    if(next)replace({wanted,seen,kept:picks.map(id=>id===swap?next:id)})
  }
  const matching=mood==='Anything'||picks.every(id=>profiles[id].mood===mood)
  function changeMood(next:Mood){setMood(next);replace(fresh())}
  function dismiss(){
    save({size,mood,maxMinutes,broadened,kept:picks,seen:draw.seen})
    close()
  }
  return <Modal pinned className="pick-for-us" close={dismiss}>
    <ModalTitle>Pick for us</ModalTitle>
    {scope&&<div className="finder-scope">
      <span title={selected?.label}>{selected?'From '+selected.label:'All games'}</span>
      <button onClick={()=>{widen(!broadened);replace(fresh())}}>{selected?'Use all games':'Use matches'}</button>
    </div>}
    <div className="finder-controls">
      <div>
        <span>Group size</span>
        <PlayerCount size={size} empty="Any size" change={n=>{setSize(n);replace(fresh())}}/>
      </div>
      <div>
        <span>Time per game</span>
        <Picker className="finder-length" label="Time per game" icon={<Clock3/>} value={maxMinutes}
          options={times.map(t=>({value:t,label:t?'Up to '+t+' min':'Any length'}))}
          onChange={adjustTime}/>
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
        {alternatives&&<button className="finder-refresh" onClick={()=>refresh()}><Shuffle/>New picks</button>}
      </div>
      <div className="finder-list" aria-live="polite">
        {picks.map((id,index)=><div className="finder-row" key={index}>
          <button className="finder-preview" onClick={()=>preview(id,size,selected?.preset(id))} aria-haspopup="dialog">
            <GameArt id={id} size="thumb"/>
            <span>
              <strong>{games[id].title}</strong>
              <small>{durationText(minutes(id,size))}</small>
              <span data-preset={selected?.preset(id)?true:undefined}>{presetLabel(selected?.preset(id))||gameInfo[id].line}</span>
            </span>
            {!alternatives&&<ChevronRight/>}
          </button>
          {alternatives&&<button className="finder-swap" aria-label={'Swap '+games[id].title} title="Swap this game"
            onClick={()=>refresh(id)}><RefreshCw/></button>}
        </div>)}
        {!picks.length?<p>{slower.length?'These games need a little more time.':
          selected?'No matches here. Try all games or change your filters.':
          'No matches yet. Try another group size or change your play filters.'}</p>:
          !matching&&<p>We included other moods that fit your group and time.</p>}
      </div>
      {launch&&picks.length>1&&<button className="finder-plan" aria-haspopup="dialog" onClick={()=>plan(true)}>
        <ListOrdered/>Use this lineup <small>{durationText(lengthOf(picks,size),'~')}</small><ArrowRight/>
      </button>}
      {(family||initial.needs.length>0)&&<p>{family?'Family games only. ':''}{initial.needs.length?'Your play filters apply.':''}</p>}
      {slower.length?<button className="secondary" onClick={()=>adjustTime(Number.isFinite(shortest)?shortest:0)}>
        <Clock3/>{Number.isFinite(shortest)?'Allow up to '+shortest+' min':'Include untimed games'}
      </button>:!picks.length&&<button className="secondary" onClick={dismiss}>Back to games<ArrowRight/></button>}
    </section>
    {planning&&launch&&<PlanPreview initial={picks} players={size} family={family}
      busy={busy} launch={launch} close={()=>plan(false)} choiceSettings={selected?.preset}/>}
  </Modal>
}
