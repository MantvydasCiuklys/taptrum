import {useState} from 'react'
import {Check, SlidersHorizontal} from 'lucide-react'
import {secondsFor,paceOptions} from '../shared/timing.mjs'
import {Modal} from './Dialog'
import CrossingBuilder from './CrossingBuilder'
import CustomCards from './CustomCards'
import {leftInPack,QuizSupply} from './QuizSupply'
import {TakeQuizHistory} from './QuizTransfer'
import type {FullPack} from './customData'
import {games,hasSpeedBonus,scoringFor} from './games'
import type {Props} from './players'
import type {Room} from './protocol'
import './setup.css'

function showTime(seconds:number){
  if(seconds<60)return seconds+'s'
  return Math.floor(seconds/60)+'m'+(seconds%60?' '+seconds%60+'s':'')
}

function topicLabel(room:Room){
  if(room.custom)return room.custom.mode==='mix'?'Mixed pack':'Custom only'
  if(!room.deck?.topics.length)return ''
  if(!room.topics.length)return room.game==='atlas'?'All regions':'All topics'
  return room.topics.length===1 ? room.topics[0] : room.topics.length+(room.game==='atlas'?' regions':' topics')
}

function PuzzleBuilder({room,busy,action,close}:Props&{close:()=>void}){
  const zoom=room.game==='lens'
  const defaults=zoom?4:6
  const [columns,choose]=useState(room.columns??defaults)
  return <Modal close={close} className="setup">
    <h2 id="modal-title">{zoom?'Under Glass':'Puzzle'} settings</h2>
    <fieldset>
      <legend>Number of {zoom?'close-ups':'pieces'}</legend>
      <div className="segmented timer-options">
        {(zoom?[3,4,5]:[6,9,12]).map((n,i)=><button key={n} aria-pressed={columns===n} onClick={()=>choose(n)}>
          {zoom?n*n:n*n*2/3}<span>{(zoom?['Small','Medium','Large']:['Easy','Medium','Hard'])[i]}</span>
        </button>)}
      </div>
      <p>{zoom?'Solve one board together. Each picture is worth up to 3 stars.':'Choose a smaller puzzle for a quick game, or leave a big one up all evening.'} You can join in at any time.</p>
    </fieldset>
    <div className="setup-actions">
      <button className="text-button" onClick={()=>choose(defaults)}>Reset</button>
      <button className="primary" disabled={busy} onClick={()=>action({type:'configure',columns},close)}>Apply settings</button>
    </div>
  </Modal>
}

function MomentBuilder({room,busy,action,close}:Props&{close:()=>void}){
  const [choice,pick]=useState(room.topics[0]||'At a party')
  const available=room.deck?.topics??[]
  const selected=available.find(topic=>topic.name===choice)
  return <Modal close={close} className="setup">
    <h2 id="modal-title">Spotted settings</h2>
    <fieldset>
      <legend>Choose an occasion</legend>
      <div className="topic-options occasion">
        {available.map(t=><button key={t.name} aria-pressed={choice===t.name} onClick={()=>pick(t.name)}>
          {choice===t.name&&<Check/>}{t.name}
        </button>)}
      </div>
      {selected&&<p className="fresh-cards">{selected.fresh} of {selected.size} moments unseen on this device.</p>}
      <p>Each card has nine moments to look out for. Guests can put their phones away and come back when they spot one.</p>
    </fieldset>
    <div className="setup-actions">
      <button className="text-button" onClick={()=>pick('At a party')}>Reset</button>
      <button className="primary" disabled={busy||!selected} onClick={()=>action({type:'configure',topics:[choice]},close)}>Apply settings</button>
    </div>
  </Modal>
}

function Builder({room,busy,action,close}:Props&{close:()=>void}){
  const {game,deck}=room
  const meta=games[game]
  const available=deck?.topics??[]
  const fixed=!meta.lengths.length
  const [rounds,pick]=useState(room.total)
  const [pace,setPace]=useState(room.pace??1)
  const [accuracyOnly,setAccuracy]=useState(!!room.accuracyOnly)
  const [topics,choose]=useState(room.topics??[])
  const [widen,setWiden]=useState(room.widen!==false)
  const [selected,selectPack]=useState<FullPack|null>()
  const pack=selected===undefined?room.custom:selected
  const [reshuffle,setReshuffle]=useState(false)
  const left=game==='quiz'?leftInPack(room.custom,pack):0
  const usable=reshuffle||!left?pack?.count??0:left
  const topicSet=available.filter(t=>topics.includes(t.name))
  const subset=topicSet.length?topicSet:available
  const count=subset.reduce((total,t)=>total+t.size,0)
  const newCards=subset.reduce((total,t)=>total+t.fresh,0)
  const players=Math.max(meta.min,room.players.filter(p=>p.connected&&!p.resting).length)
  const needed=game==='tales'?players*3:game==='identity'?rounds*players:['relay','draw'].includes(game)?players:rounds
  const trivia=game==='quiz'||game==='vault'
  const noun=game==='rank'?'scenarios':game==='tales'?'story ideas':trivia?'questions':game==='identity'?'identities':game==='atlas'?'cities':game==='setlist'?'song cues':'words'
  const otherFresh=(deck?.fresh??0)-newCards
  const showOthers=trivia&&topics.length>0
  const vote=['punchline','whosaid','imposter','readroom','jobs','train','vault','museum','shelf','tales'].includes(game)
  const detail=game==='edit'?'dispute':game==='relay'?'caption':vote?'vote':null
  function toggle(topic:string){
    const value=topics.includes(topic)?topics.filter(t=>t!==topic):[...topics,topic]
    choose(value.length===available.length?[]:value)
  }
  function apply(){
    const custom=selected===null?{mode:'off' as const}:selected
    action({type:'configure',restartPack:reshuffle,rounds:fixed?undefined:rounds,pace,topics,custom,widen:trivia?widen:undefined,
      accuracyOnly:hasSpeedBonus(game)?accuracyOnly:undefined},close)
  }
  return <Modal close={close} className="setup">
    <h2 id="modal-title">Game settings</h2>
    <div className="setup-body">
      <fieldset>
        <legend>{game==='quiz'&&pack?.mode==='only'?'Maximum rounds':'Rounds'}</legend>
        {fixed?<p>One turn for every player.</p>:<div className="segmented">
          {meta.lengths.map(n=><button key={n} aria-pressed={rounds===n} onClick={()=>pick(n)}>{n}</button>)}
        </div>}
        {game==='quiz'&&pack?.mode==='only'&&usable<rounds&&
          <p className="fresh-cards">The game will end after {usable===1?'one round':usable+' rounds'} to avoid repeating questions.</p>}
      </fieldset>
      <fieldset>
        <legend>Timer</legend>
        <div className="segmented timer-options">
          {paceOptions.map(({label,value})=><button key={value} aria-pressed={value===pace} onClick={()=>setPace(value)}>
            {showTime(secondsFor(game,value))}<span>{label}</span>
          </button>)}
        </div>
        {game==='shop'?<p>Choose three items each round. Everyone gets {showTime(secondsFor(game,pace))} for each pick.</p>:
          game==='sky'?<p>Each attempt lasts {showTime(secondsFor(game,pace))}. If you miss, try the same cards again with a clue.</p>:
          game==='rank'?<p>Rank the objects in {showTime(secondsFor(game,pace))}, then take {showTime(secondsFor(game,pace,'revise'))} to talk it over and vote again.</p>:
          game==='bill'?<p>Directors get {showTime(secondsFor(game,pace))} to name a film. Everyone has {showTime(secondsFor(game,pace,'vote'))} to match the posters.</p>:
          game==='shelf'?<p>Study the shelf for {showTime(secondsFor(game,pace))}, then answer in {showTime(secondsFor(game,pace,'vote'))}.</p>:detail?<p>Each {detail==='caption'?'caption':game==='readroom'?'prediction':'vote'} gets {showTime(secondsFor(game,pace,detail))}.</p>:
          <p>Need longer? Add 30 seconds during play.</p>}
      </fieldset>
      {hasSpeedBonus(game)&&<fieldset>
        <legend>Scoring for this room</legend>
        <div className="segmented scoring-options">
          <button aria-pressed={!accuracyOnly} onClick={()=>setAccuracy(false)}>Speed bonus</button>
          <button aria-pressed={accuracyOnly} onClick={()=>setAccuracy(true)}>Accuracy only</button>
        </div>
        <p aria-live="polite">{scoringFor(game,accuracyOnly)}</p>
      </fieldset>}
      <CustomCards game={game} value={pack} needed={needed} busy={busy} onChange={value=>{selectPack(value);setReshuffle(false)}}/>
      {game==='quiz'&&pack&&left<pack.count&&<fieldset className="pack-progress">
        <p className="fresh-cards">{left?'You have '+left+' of '+pack.count+' questions left in this room.':
          pack.mode==='only'?'Pack complete. Choose Replay pack in the lobby to start over.':
          'Pack complete. Only built-in questions will appear.'}</p>
        {(left>0||pack.mode==='mix')&&<label className="fresh-switch">
          <input type="checkbox" checked={reshuffle} onChange={e=>setReshuffle(e.target.checked)}/>
          <span>Start this pack over, including played questions</span>
        </label>}
      </fieldset>}
      {available.length>0&&pack?.mode!=='only'&&<fieldset>
        <legend>{game==='atlas'?'Regions':'Topics'}</legend>
        <div className="topic-options">
          <button aria-pressed={!topics.length} onClick={()=>choose([])}>{game==='atlas'?'All regions':'All topics'}</button>
          {available.map(t=><button key={t.name} aria-pressed={topics.includes(t.name)}
            onClick={()=>toggle(t.name)}>{topics.includes(t.name)&&<Check/>}{t.name}</button>)}
        </div>
        <p aria-live="polite" className="fresh-cards">
          {count<needed?(game==='tales'?'Choose more topics to give every speaker three fresh ideas.':'Choose more topics to avoid repeats in this game.'):
            newCards===count?count.toLocaleString()+' '+noun+' ready to play.':
              newCards.toLocaleString()+' of '+count.toLocaleString()+' '+noun+' are new to the host.'}
          {newCards<needed&&(showOthers&&widen&&otherFresh>0?
            ' Up to '+otherFresh.toLocaleString()+' new questions are available in other topics.':
            count>=needed?' Once you’ve seen them all, the deck reshuffles.':'')}
        </p>
        {showOthers&&<label className="fresh-switch">
          <input type="checkbox" checked={widen} onChange={e=>setWiden(e.target.checked)}/>
          <span>Use fresh questions from other topics when these run out</span>
        </label>}
        {trivia&&<p className="history-note">Trivia Rush and Bank It share question history in the host’s browser.</p>}
        {trivia&&(room.me==='host'||room.hosting)&&<TakeQuizHistory/>}
      </fieldset>}
    </div>
    <div className="setup-actions">
      <button className="text-button" onClick={()=>{pick(meta.rounds);choose([]);setPace(1);setAccuracy(false);setWiden(true);selectPack(undefined);setReshuffle(false)}}>Reset</button>
      <button className="primary" onClick={apply} disabled={busy}>Apply settings</button>
    </div>
  </Modal>
}

export default function GameSettings(props:Props){
  const {room}=props
  const [open,setOpen]=useState(false)
  const fixed=!games[room.game].lengths.length
  const puzzle=room.game==='mosaic'
  const total=room.game==='quiz'&&room.custom?.mode==='only'?Math.min(room.total,room.custom.remaining||room.custom.count):room.total
  const Panel=room.game==='cross'?CrossingBuilder:puzzle||room.game==='lens'?PuzzleBuilder:room.game==='spotted'?MomentBuilder:Builder
  if(room.game==='buzzer')return <div className="lobby-setting">
    <div className="settings-summary"><span>Untimed</span><span>Host asks the questions</span></div>
  </div>
  return <>
    <div className="lobby-setting">
      <div className="settings-summary">
        {room.game==='cross'?<><span>{room.wordGrid?'Custom grid':'Random grid'}</span><span>Up to 14 turns</span></>:
          room.game==='spotted'?<span>Untimed</span>:room.game==='lens'?<><span>{(room.columns??4)**2} close-ups</span><span>Untimed</span></>:puzzle?<><span>{(room.columns??6)**2*2/3} pieces</span><span>Untimed</span></>:<>
          <span>{fixed?'1 per player':total+(total===1?' round':' rounds')}</span>
          <span>{showTime(secondsFor(room.game,room.pace))}</span>
        </>}
        {topicLabel(room)&&<span>{topicLabel(room)}</span>}
        <QuizSupply room={room}/>
        {room.accuracyOnly&&hasSpeedBonus(room.game)&&<span>Accuracy only</span>}
      </div>
      <button className="small secondary" onClick={()=>setOpen(true)}><SlidersHorizontal/>Settings</button>
    </div>
    {open&&<Panel {...props} close={()=>setOpen(false)}/>}
  </>
}
