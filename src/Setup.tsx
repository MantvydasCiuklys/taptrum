import {useState} from 'react'
import {Check, ChevronDown, ChevronRight, Clock3, LayoutGrid, SlidersHorizontal, Snowflake} from 'lucide-react'
import {factsEach,secondsFor,paceOptions,sizesBallot,turnOptions,usualTurns} from '../shared/timing.mjs'
import {friendGames} from '../shared/custom.mjs'
import {guestLength} from '../shared/guestCards.mjs'
import {Modal,ModalTitle} from './Dialog'
import DifficultyControl from './DifficultyControl'
import {topicsAtLevel} from './quizLevels'
import CrossingBuilder from './CrossingBuilder'
import CustomCards from './CustomCards'
import Categories,{categoryLabel,currentSelection,hasCategories,inMix} from './Categories'
import {holidayTopic,inHolidaySeason} from './season'
import {leftInPack,QuizSupply} from './QuizSupply'
import {TakeQuizHistory} from './QuizTransfer'
import {dropDraft,type FullPack} from './customData'
import {gameLength} from './filters'
import {games,hasSpeedBonus,scoringFor} from './games'
import type {Props} from './players'
import type {Room} from './protocol'
import './setup.css'

function showTime(seconds:number){
  if(seconds<60)return seconds+'s'
  return Math.floor(seconds/60)+'m'+(seconds%60?' '+seconds%60+'s':'')
}

function openingTime(game:Room['game'],pace:number,players:number){
  return showTime(game==='whosaid'?secondsFor(game,pace,'write',factsEach(players)):secondsFor(game,pace,undefined,0,players))
}

// The only topic these games have is the holidays, beside their usual mix.
function seasonal(room:Room){
  return room.deck?.topics.length===1&&room.deck.topics[0].name===holidayTopic
}

function topicLabel(room:Room){
  if(room.playlist)return 'Host playlist'
  if(room.custom)return room.custom.mode==='mix'?'Mixed pack':'Custom only'
  if(!room.deck?.topics.length)return ''
  if(!room.topics.length)return seasonal(room)?'':room.game==='atlas'?'All regions':'All topics'
  return room.topics.length===1 ? room.topics[0] : room.topics.length+(room.game==='atlas'?' regions':' topics')
}

function PuzzleBuilder({room,busy,action,close}:Props&{close:()=>void}){
  const zoom=room.game==='lens'
  const defaults=zoom?4:6
  const [columns,choose]=useState(room.columns??defaults)
  return <Modal pinned close={close} className="setup">
    <ModalTitle>{zoom?'Under Glass':'Puzzle'} settings</ModalTitle>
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
  return <Modal pinned close={close} className="setup">
    <ModalTitle>Spotted settings</ModalTitle>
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
  const {game}=room
  const [closeWords,pair]=useState(!!room.closeWords)
  const [duo,setDuo]=useState(!!room.duo)
  const [lastChance,setLastChance]=useState(room.lastChance!==false)
  const [chooseWord,setChooseWord]=useState(room.chooseWord!==false)
  const canCollect=!room.family&&!room.unpicked&&!!guestLength(game)
  const [collect,setCollect]=useState(!!room.guestCards)
  const [debate,setDebate]=useState(!!room.debate)
  const [playoffs,setPlayoffs]=useState(!!room.playoffs)
  const [teamRelay,setTeamRelay]=useState(!!room.teamRelay)
  const deck=closeWords===!!room.closeWords?room.deck:room.deck?.alternate
  const meta=games[game]
  const [difficulty,setDifficulty]=useState(room.difficulty??'mixed')
  const available=room.playlist?[]:topicsAtLevel(deck?.topics??[],difficulty)
  const fixed=!meta.lengths.length
  const [rounds,pick]=useState(room.total)
  const [turns,setTurns]=useState(room.turns)
  const [columns,setColumns]=useState(room.columns??3)
  const [pace,setPace]=useState(room.pace??1)
  const [accuracyOnly,setAccuracy]=useState(!!room.accuracyOnly)
  const categories=hasCategories(room)
  const [selection,choose]=useState(()=>currentSelection(room))
  const {topics,widen,randomCategory}=selection
  const [picking,setPicking]=useState(false)
  const [selected,selectPack]=useState<FullPack|null>()
  const pack=selected===undefined?room.custom:selected
  const missingPairs=!!(closeWords&&pack&&!pack.paired)
  const [reshuffle,setReshuffle]=useState(false)
  const left=game==='quiz'?leftInPack(room.custom,pack):0
  const usable=reshuffle||!left?pack?.count??0:left
  const topicSet=available.filter(t=>topics.includes(t.name))
  const subset=topicSet.length?topicSet:available.filter(t=>inMix(game,t.name))
  const count=subset.reduce((total,t)=>total+t.size,0)
  const newCards=subset.reduce((total,t)=>total+t.fresh,0)
  const players=Math.max(meta.min,room.players.filter(p=>p.connected&&!p.resting).length)
  const needed=game==='tales'?players*3*(turns??1):game==='identity'?rounds*players:turns?players*turns:game==='relay'||game==='frame'?players:rounds
  const trivia=game==='quiz'||game==='vault'
  const noun=game==='auction'?'lots':game==='receipt'?'prices':game==='potato'?'cards':
    game==='intro'?'tunes':game==='rank'?'scenarios':game==='tales'?'story ideas':game==='atlas'?'cities':game==='setlist'?'song cues':seasonal(room)?'cards':'words'
  const vote=['soundbooth','photo','punchline','whosaid','imposter','readroom','jobs','train','vault','museum','shelf','tales','frame'].includes(game)
  const detail=game==='edit'?'dispute':game==='echo'?'solve':game==='relay'?'caption':vote?'vote':null
  const length=gameLength(game,{rounds:Math.min(rounds,room.playlist?.count??rounds,game==='quiz'&&pack?.mode==='only'?usable:rounds),turns,pace,players})
  function toggle(topic:string){
    const value=topics.includes(topic)?topics.filter(t=>t!==topic):[...topics,topic]
    choose({...selection,topics:value.length===available.length&&!seasonal(room)?[]:value})
  }
  function apply(){
    const custom=selected===null?{mode:'off' as const}:selected
    action({type:'configure',restartPack:reshuffle,rounds:fixed?undefined:rounds,turns:turns===room.turns?undefined:turns,pace,topics:room.playlist?undefined:topics,custom,widen:trivia?widen:undefined,
      difficulty:trivia?difficulty:undefined, randomCategory:categories?randomCategory:undefined,
      guestCards:canCollect?collect:undefined,
      columns:game==='picture'?columns:undefined,
      closeWords:game==='imposter'?closeWords:undefined,
      duo:game==='imposter'?duo:undefined,
      lastChance:game==='imposter'?lastChance:undefined,
      chooseWord:game==='draw'?chooseWord:undefined,
      debate:game==='dilemma'?debate:undefined,
      playoffs:game==='punchline'?playoffs:undefined,
      teamRelay:game==='flip'?teamRelay:undefined,
      accuracyOnly:hasSpeedBonus(game)?accuracyOnly:undefined},()=>{if(selected!==undefined)dropDraft(game);close()})
  }
  // A stray tap outside shouldn't throw away a pack someone just picked.
  const now=JSON.stringify([rounds,turns,columns,pace,accuracyOnly,difficulty,closeWords,selection,selected,reshuffle,
    duo,lastChance,chooseWord,collect,debate,playoffs,teamRelay])
  const [before]=useState(now)
  const [leaving,leave]=useState(false)
  if(leaving)return <Modal close={()=>leave(false)} className="setup-leave">
    <ModalTitle>Apply your changes?</ModalTitle>
    <p>{selected?'Your custom cards and new settings aren’t in the game yet.':'The new settings aren’t in the game yet.'}</p>
    <div className="dialog-actions">
      <button className="secondary" onClick={close}>Discard</button>
      <button className="primary" disabled={busy||missingPairs} onClick={apply}>Apply</button>
    </div>
  </Modal>
  return <>
  <Modal pinned close={()=>now===before?close():leave(true)} className="setup">
    <ModalTitle>Game settings</ModalTitle>
    <div className="setup-body">
      {game==='picture'&&<fieldset>
        <legend>Picture size</legend>
        <div className="segmented scoring-options">
          {[3,4].map(n=><button key={n} aria-pressed={columns===n} onClick={()=>setColumns(n)}>
            {n} × {n} · {n+1} pieces
          </button>)}
        </div>
        <p>Try the larger grid for a tougher round.</p>
      </fieldset>}
      {game==='imposter'&&<fieldset>
        <legend>Imposter mode</legend>
        <div className="segmented scoring-options">
          <button aria-pressed={!closeWords} onClick={()=>pair(false)}>Classic</button>
          <button aria-pressed={closeWords} onClick={()=>pair(true)}>Close words</button>
        </div>
        <p aria-live="polite">{closeWords?'One person gets a similar word. Nobody knows who it is, even the imposter.':'The imposter sees only the category and has to bluff.'}</p>
        <label className="fresh-switch">
            <input type="checkbox" checked={lastChance} onChange={event=>setLastChance(event.target.checked)}/>
            <span><b>Last guess</b> · A caught imposter gets {showTime(secondsFor(game,pace,'steal'))} to guess the word and steal the round.</span>
        </label>
        {!closeWords&&<>
          <label className="fresh-switch">
            <input type="checkbox" checked={duo} onChange={event=>setDuo(event.target.checked)}/>
            <span><b>Two imposters</b> · With 6+ players, partners know each other. Catch either one to beat both.</span>
          </label>
          {duo&&players<6&&<p role="status">One imposter until six players are ready.</p>}
        </>}
      </fieldset>}
      {game==='draw'&&<fieldset>
        <legend>Artist’s word</legend>
        <div className="segmented scoring-options">
          <button aria-pressed={chooseWord} onClick={()=>setChooseWord(true)}>Pick from three</button>
          <button aria-pressed={!chooseWord} onClick={()=>setChooseWord(false)}>Instant word</button>
        </div>
        <p aria-live="polite">{chooseWord?'The artist gets '+showTime(secondsFor(game,pace,'chooseWord'))+' to choose from up to three words. Drawing time starts after the pick.':'Deal one word and start the drawing clock right away.'}</p>
      </fieldset>}
      {game==='dilemma'&&<fieldset>
        <legend>After the vote</legend>
        <div className="segmented scoring-options">
          <button aria-pressed={!debate} onClick={()=>setDebate(false)}>Quick reveal</button>
          <button aria-pressed={debate} onClick={()=>setDebate(true)}>Debate</button>
        </div>
        <p aria-live="polite">{debate?'If the room splits, take '+showTime(secondsFor(game,pace,'debate'))+' to debate. Each voter can switch once. Only the final vote scores.':'Reveal the winning side right away.'}</p>
      </fieldset>}
      {game==='punchline'&&<fieldset>
        <legend>Voting</legend>
        <div className="segmented scoring-options">
          <button aria-pressed={!playoffs} onClick={()=>setPlayoffs(false)}>One vote</button>
          <button aria-pressed={playoffs} onClick={()=>setPlayoffs(true)}>Playoffs</button>
        </div>
        <p aria-live="polite">{playoffs?'With three or more replies, the top two can face off in a '+showTime(secondsFor(game,pace,'playoff'))+' playoff. Finalists sit out. Each vote in either round earns 500.':'One anonymous ballot. Each vote earns the writer 500 points.'}</p>
      </fieldset>}
      {game==='flip'&&<fieldset>
        <legend>Flip It mode</legend>
        <div className="segmented scoring-options">
          <button aria-pressed={!teamRelay} onClick={()=>setTeamRelay(false)}>{room.teams?'All give clues':'Individual'}</button>
          <button aria-pressed={teamRelay} onClick={()=>setTeamRelay(true)}>Team relay</button>
        </div>
        <p aria-live="polite">{teamRelay?'With 4+ players, two teams take turns. When time runs out, the other team gets '+showTime(secondsFor(game,pace,'steal'))+' to steal a point on a fresh card. In smaller groups, everyone gives clues.':'Everyone gives clues. Each correct guess earns a point. With 3+ players, the guesser can give 2 bonus points for the best clues.'}</p>
        {teamRelay&&pack?.mode==='only'&&<p>Steals need an unused card in the pack.</p>}
      </fieldset>}
      {categories&&pack?.mode!=='only'&&<fieldset>
        <legend>{pack?'Built-in categories':'Categories'}</legend>
        <button className="secondary category-settings" aria-haspopup="dialog" onClick={()=>setPicking(true)}>
          <LayoutGrid/><span>{categoryLabel(selection,game)}</span>
          {!randomCategory&&<small>{newCards.toLocaleString()} new</small>}<ChevronRight/>
        </button>
      </fieldset>}
      {trivia&&pack?.mode!=='only'&&
        <DifficultyControl value={difficulty} onChange={setDifficulty} custom={!!pack} details/>}
      <fieldset>
        <legend>{game==='quiz'&&pack?.mode==='only'?'Maximum rounds':game==='wake'?'Race legs':turns?'Turns each':'Rounds'}</legend>
        {turns?<div className="segmented">
          {turnOptions.filter(n=>n===1||game!=='plot'||n*players<=12).map(n=><button key={n} aria-pressed={turns===n} onClick={()=>setTurns(n)}>{n}</button>)}
        </div>:fixed?<p>{game==='frame'?'One drawing from every player.':game==='echo'?'Everyone guesses once, in pairs with eight or more players.':players<=4?'Up to two facts from every player.':'One fact from every player.'}</p>:<div className="segmented">
          {meta.lengths.map(n=><button key={n} aria-pressed={rounds===n} onClick={()=>pick(n)}>{n}</button>)}
        </div>}
        {game==='flip'&&teamRelay&&<p>Both teams get equal time. On the smaller team, the extra turn rotates between players.</p>}
        {game==='brain'&&<p>Everyone guesses {turns===1?'once':turns===2?'twice':(turns??1)+' times'}. Other players write two clues each. Matching clues survive. If none match, one clue gets through.</p>}
        {game==='callback'&&<p>{rounds/2} scenes to describe, then the same {rounds/2} to mime in a different order. {players>rounds?'Choose '+(Math.ceil(players/2)*2)+' rounds to give everyone a turn.':'Everyone gets a turn to give a clue.'}</p>}
        {room.playlist&&room.playlist.count<rounds&&<p className="fresh-cards">This game will end after {room.playlist.count} songs to avoid repeats.</p>}
        {game==='quiz'&&pack?.mode==='only'&&usable<rounds&&
          <p className="fresh-cards">The game will end after {usable===1?'one round':usable+' rounds'} to avoid repeating questions.</p>}
        {friendGames.includes(game)&&deck&&!topics.length&&pack?.mode!=='only'&&<p className="fresh-cards">
          {deck.fresh!==deck.size&&deck.fresh.toLocaleString()+' of '}
          {deck.size.toLocaleString()} {room.family?'family':'built-in'} prompts {deck.fresh===deck.size?'ready to play.':'new to the host.'}
          {deck.fresh<needed&&' The deck reshuffles after the last one.'}
        </p>}
      </fieldset>
      <fieldset>
        <legend>Timer</legend>
        <div className="segmented timer-options">
          {paceOptions.map(({label,value})=><button key={value} aria-pressed={value===pace} onClick={()=>setPace(value)}>
            {openingTime(game,value,players)}<span>{label}</span>
          </button>)}
        </div>
        {game==='whosaid'?<p>Write for {openingTime(game,pace,players)}, then take {showTime(secondsFor(game,pace,'vote'))} to guess each author.</p>:
          game==='brain'?<p>Writers get {showTime(secondsFor(game,pace,undefined,0,players))} to write two clues. The guesser then has {showTime(secondsFor(game,pace,'solve'))} to solve it.</p>:
          sizesBallot(game)?<p>Voting time grows with the number of entries.</p>:
          secondsFor(game,1,undefined,0,players)<meta.seconds?<p>Turns get shorter in a big group, so everyone gets a go sooner.</p>:
          game==='intro'?<p>The host plays three clips, each longer than the last.</p>:
          game==='link'?<p>Write your clue in {showTime(secondsFor(game,pace))}. Then take {showTime(secondsFor(game,pace,'vote'))} to find the pairs.</p>:
          game==='receipt'?<p>Invent a price in {showTime(secondsFor(game,pace))}. Then take {showTime(secondsFor(game,pace,'vote'))} to find the real one.</p>:
          game==='potato'?<p>One timer for the whole table. A longer round gives more players time to pass the potato.</p>:
          game==='alibi'?<p>Study the alibi or pick questions in {showTime(secondsFor(game,pace))}. Then take {showTime(secondsFor(game,pace,'interview'))} for the interview.</p>:
          game==='auction'?<p>Each lot gets {showTime(secondsFor(game,pace))}. A late bid leaves at least three seconds to respond.</p>:
          game==='story'?<p>Each writer gets {showTime(secondsFor(game,pace))} per word. After three turns each, everyone gets {showTime(secondsFor(game,pace,'vote'))} to find a hidden word.</p>:
          game==='parcel'?<p>Each case has three shifts of {showTime(secondsFor(game,pace))}, then {showTime(secondsFor(game,pace,'accuse'))} to discuss and vote.</p>:
          game==='shop'?<p>Choose three items each round. Everyone gets {showTime(secondsFor(game,pace))} for each pick.</p>:
          game==='sky'?<p>Each attempt lasts {showTime(secondsFor(game,pace))}. If you miss, try the same cards again with a clue.</p>:
          game==='rank'?<p>Rank the objects in {showTime(secondsFor(game,pace))}, then take {showTime(secondsFor(game,pace,'revise'))} to talk it over and vote again.</p>:
          game==='bill'?<p>Directors get {showTime(secondsFor(game,pace))} to name a film. Everyone has {showTime(secondsFor(game,pace,'vote'))} to match the posters.</p>:
          game==='shelf'?<p>Study the shelf for {showTime(secondsFor(game,pace))}, then answer in {showTime(secondsFor(game,pace,'vote'))}.</p>:detail?<p>Each {detail==='caption'?'caption':detail==='solve'?'guess':game==='readroom'?'prediction':'vote'} gets {showTime(secondsFor(game,pace,detail))}.</p>:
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
      {canCollect&&<fieldset>
        <legend>Guest cards</legend>
        <label className="fresh-switch">
          <input type="checkbox" checked={collect} disabled={!!pack}
            aria-label="Allow guest cards" onChange={e=>setCollect(e.target.checked)}/>
          <span><b>Allow guest cards</b> · Players can add up to three secret prompts each from their phones.</span>
        </label>
        <p>{pack?'Remove the custom pack to use guest cards.':
          room.guestCards?.count&&!collect?'Applying this change clears the submitted cards.':
          'Guest cards mix with built-in prompts for this game only. The author never gets their own card.'}</p>
        {game==='flip'&&collect&&<p>Players need to join by QR to send cards.</p>}
      </fieldset>}
      {!room.family&&!collect&&<CustomCards game={game} value={pack} needed={needed} busy={busy} closeWords={closeWords} onChange={value=>{selectPack(value);setReshuffle(false)}}/>}
      {game==='quiz'&&pack&&left<pack.count&&<fieldset className="pack-progress">
        <p className="fresh-cards">{left?'You have '+left+' of '+pack.count+' questions left in this room.':
          pack.mode==='only'?'Pack complete. Choose Replay pack in the lobby to start over.':
          'Pack complete. Only built-in questions will appear.'}</p>
        {(left>0||pack.mode==='mix')&&<label className="fresh-switch">
          <input type="checkbox" checked={reshuffle} onChange={e=>setReshuffle(e.target.checked)}/>
          <span>Start this pack over, including played questions</span>
        </label>}
      </fieldset>}
      {!categories&&available.length>0&&pack?.mode!=='only'&&<fieldset>
        <legend>{game==='atlas'?'Regions':'Topics'}</legend>
        <div className="topic-options">
          <button aria-pressed={!topics.length} onClick={()=>choose({...selection,topics:[]})}>{game==='atlas'?'All regions':seasonal(room)?'Usual mix':'All topics'}</button>
          {available.map(t=><button key={t.name} aria-pressed={topics.includes(t.name)}
            onClick={()=>toggle(t.name)}>{topics.includes(t.name)&&<Check/>}{t.name}</button>)}
        </div>
        {(!seasonal(room)||topics.length>0)&&<p aria-live="polite" className="fresh-cards">
          {count<needed?(game==='tales'?'Choose more topics to give every speaker three fresh ideas.':'Choose more topics to avoid repeats in this game.'):
            newCards===count?count.toLocaleString()+' '+noun+' ready to play.':
              newCards.toLocaleString()+' of '+count.toLocaleString()+' '+noun+' are new to the host.'}
          {newCards<needed&&count>=needed?' Once you’ve seen them all, the deck reshuffles.':''}
        </p>}
      </fieldset>}
      {(game==='poll'||game==='intro')&&<p className="history-note">
        {game==='poll'?'The poll answers come from published surveys. ':'Built-in tunes are arranged for Taptrum. '}
        <a href="/credits.html" target="_blank" rel="noreferrer">Sources</a>
      </p>}
      {trivia&&pack?.mode!=='only'&&<fieldset>
        <p className="history-note">Trivia Rush and Bank It share question history in the host’s browser. <a href="/credits.html" target="_blank" rel="noreferrer">Question sources</a></p>
        {(room.me==='host'||room.hosting)&&<TakeQuizHistory/>}
      </fieldset>}
    </div>
    <div className="setup-actions">
      {missingPairs&&<p role="status">Add a second word to each custom card, remove the pack or choose Classic.</p>}
      <button className="text-button" onClick={()=>{
        pick(meta.rounds);setTurns(turns&&usualTurns(players));setColumns(3);pair(false);setLastChance(true);setDuo(false);setChooseWord(true)
        setDebate(false);setPlayoffs(false);setTeamRelay(false);setDifficulty('mixed');choose({topics:[],randomCategory:false,widen:false})
        setPace(1);setAccuracy(false);setReshuffle(false);setCollect(false)
      }}>Reset</button>
      {length&&<span className="setup-length" aria-live="polite"><Clock3/>About {length} min</span>}
      <button className="primary" aria-label="Apply settings" onClick={apply} disabled={busy||missingPairs}>Apply <i>settings</i></button>
    </div>
  </Modal>
  {picking&&<Categories room={{...room,deck,closeWords}} value={selection} difficulty={difficulty} rounds={rounds} mixed={!!pack}
    busy={busy} embedded close={()=>setPicking(false)} apply={choice=>{choose(choice);setPicking(false)}}/>}
  </>
}

export default function GameSettings(props:Props&{sharing?:number}){
  const {room,sharing}=props
  const [open,setOpen]=useState(false)
  const [picking,setPicking]=useState(false)
  const categories=hasCategories(room)&&room.custom?.mode!=='only'
  const value=currentSelection(room)
  const festive=!room.family&&!room.custom&&!value.topics.length&&!value.randomCategory&&inHolidaySeason()&&
    !!room.deck?.topics.some(topic=>topic.name===holidayTopic)
  const fixed=!games[room.game].lengths.length
  const puzzle=room.game==='mosaic'
  const total=room.playlist?Math.min(room.total,room.playlist.count):room.game==='quiz'&&room.custom?.mode==='only'?Math.min(room.total,room.custom.remaining||room.custom.count):room.total
  // Names passed around on one phone never join the room.
  const players=sharing??room.players.filter(p=>p.connected&&!p.resting).length
  const turns=sharing&&room.turns?room.setTurns??usualTurns(sharing):room.turns
  const length=gameLength(room.game,{rounds:total,turns,pace:room.pace??1,players})
  const Panel=room.game==='cross'?CrossingBuilder:puzzle||room.game==='lens'?PuzzleBuilder:room.game==='spotted'?MomentBuilder:Builder
  if(room.game==='buzzer')return <div className="lobby-setting">
    <div className="settings-summary"><span>Untimed</span><span>Host asks the questions</span></div>
  </div>
  return <>
    <div className={categories?'lobby-setting with-categories':'lobby-setting'}>
      <div className="settings-summary">
        {room.game==='cross'?<><span>{room.wordGrid?'Custom grid':'Random grid'}</span><span>Up to 14 turns</span></>:
          room.game==='spotted'?<span>Untimed</span>:room.game==='lens'?<><span>{(room.columns??4)**2} close-ups</span><span>Untimed</span></>:puzzle?<><span>{(room.columns??6)**2*2/3} pieces</span><span>Untimed</span></>:<>
          {room.game==='picture'&&<span>{room.columns} × {room.columns}</span>}
          {room.closeWords&&<span>Close words</span>}
          {room.game==='imposter'&&!room.closeWords&&room.duo&&<span>Two imposters at 6+</span>}
          {room.game==='imposter'&&room.lastChance&&<span>Last guess</span>}
          {room.game==='draw'&&<span>{room.chooseWord?'Artist picks':'Instant word'}</span>}
          {room.debate&&<span>Debate</span>}
          {room.playoffs&&<span>Playoffs</span>}
          {room.teamRelay&&<span>Team relay at 4+</span>}
          <span>{room.game==='whosaid'?factsEach(players)===2?'1–2 facts each':'1 fact each':
            turns?turns===1?'1 turn each':turns+' turns each':fixed&&room.game!=='echo'?'1 per player':room.game==='wake'?total+' legs':total+(total===1?' round':' rounds')}</span>
          <span>{openingTime(room.game,room.pace??1,room.game==='whosaid'?players:Math.ceil(total/(room.turns??1)))}{room.game==='flip'?' each':''}</span>
          {length&&<span aria-label={'About '+length+' minutes'}>~{length} min</span>}
        </>}
        {(!categories||room.custom)&&topicLabel(room)&&<span>{topicLabel(room)}</span>}
        <QuizSupply room={room}/>
        {room.accuracyOnly&&hasSpeedBonus(room.game)&&<span>Accuracy only</span>}
      </div>
      {categories&&<button className="small secondary category-trigger" aria-haspopup="dialog"
        aria-label={'Categories, '+categoryLabel(value,room.game)} onClick={()=>setPicking(true)}>
        <LayoutGrid/><span>{categoryLabel(value,room.game)}</span><ChevronDown/>
      </button>}
      {!(room.game==='cross'&&room.family)&&<button className="small secondary" onClick={()=>setOpen(true)}><SlidersHorizontal/>Settings</button>}
    </div>
    {festive&&<button className="season-offer" disabled={props.busy}
      onClick={()=>props.action({type:'configure',topics:[holidayTopic],randomCategory:categories?false:undefined})}>
      <Snowflake/>{room.game==='quiz'||room.game==='vault'?'Play winter holiday questions':'Play winter holiday cards'}
    </button>}
    {!room.family&&seasonal(room)&&!room.custom&&room.topics.length>0&&<button className="season-offer" disabled={props.busy}
      onClick={()=>props.action({type:'configure',topics:[]})}>
      <Snowflake/>Back to the usual mix
    </button>}
    {categories&&room.difficulty&&<DifficultyControl value={room.difficulty} custom={!!room.custom}
      busy={props.busy} onChange={difficulty=>props.action({type:'configure',difficulty})}/>}
    {picking&&categories&&<Categories room={room} value={value} rounds={total} mixed={!!room.custom}
      busy={props.busy} close={()=>setPicking(false)} apply={selection=>props.action({type:'configure',...selection},()=>setPicking(false))}/>}
    {open&&<Panel {...props} close={()=>setOpen(false)}/>}
  </>
}
