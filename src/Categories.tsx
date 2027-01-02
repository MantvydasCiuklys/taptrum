import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Check, Dices, Search, Shuffle, X} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {categoryGames,games} from './games'
import {flipAdult} from '../shared/custom.mjs'
import type {Difficulty,Room} from './protocol'
import {difficultyLabels,freshParty,specialistRisk,topicsAtLevel} from './quizLevels'
import {respell} from '../shared/known-games.mjs'
import {holidayTopic,inHolidaySeason} from './season'

export type Selection={topics:string[];randomCategory:boolean;widen:boolean}

const winterOptIn=(game?:Room['game'])=>game==='mime'||game==='describe'
export const inMix=(game:Room['game'],name:string)=>name!==flipAdult&&(!winterOptIn(game)||name!==holidayTopic)

export function hasCategories(room:Room){
  return !room.playlist&&!!room.deck?.topics.length&&categoryGames.includes(room.game)
}

export function currentSelection(room:Room):Selection{
  const topics=room.randomCategory?[]:room.topics??[]
  return {topics,randomCategory:!!room.randomCategory,widen:!!topics.length&&!!room.widen}
}

export function categoryLabel({topics,randomCategory}:Selection,game?:Room['game']){
  if(randomCategory)return 'Random category'
  if((game==='flip'||winterOptIn(game))&&!topics.length)return 'Party mix'
  if(topics.length>1&&topics.includes(flipAdult))return topics.length+' categories · 18+'
  if(!topics.length)return 'All categories'
  return topics.length===1?topics[0]:topics.length+' categories'
}

// Let a host search by the words they'd use at the table.
const keywords:Record<string,string>={
  Family:'junior children kids easy family friendly', Junior:'children kids easy family friendly',
  'Odd but true':'weird facts fun facts strange unusual surprising curious oddities quirky bizarre party trivia',
  [holidayTopic]:'christmas xmas santa new year hanukkah festive seasonal december party',
  'Silly scenes':'funny actions jokes phrases',
  'Quick moves':'verbs actions gestures', 'School days':'classroom supplies',
  'Wheels & wings':'cars transport vehicles planes', 'Time to party':'birthday celebration',
  'Magic & mystery':'wizards fantasy ghosts', 'Food & drink':'cooking meals snacks',
  'Music & dance':'singing instruments musicians', 'Games & toys':'games play playground',
  'World tour':'places countries cities travel landmarks geography', 'Perfect pairs':'duos both',
  Sayings:'phrases idioms expressions', Places:'locations buildings', Fantasy:'magic myths legends',
  Actions:'mime charades', 'Voices & accents':'sounds impressions',
  'Animal moves':'animals pets wildlife', 'Pet mischief':'dogs cats animals pets',
  'Food on the loose':'snacks kitchen',
  'Wings & bugs':'insects flying birds', 'Animal antics':'zoo wildlife farm',
  Underwater:'sea ocean fish', 'Weather & plants':'nature outdoors garden',
  'Space & magic':'fantasy wizard alien', 'Living objects':'things home',
  'Wild rides':'travel cars transport', 'Little disasters':'funny mishaps accidents',
  'On the move':'travel cars transport', 'Stage & screen':'music acting movies dancing',
  'On the job':'work jobs professions', 'In the kitchen':'food cooking eating',
  'Getting ready':'dressing clothes grooming', Playtime:'games toys',
  'Make-believe':'fantasy magic adventure', 'Jobs & people':'work professions',
  'School & tech':'gadgets technology', Showtime:'movies music entertainment',
  'Social life':'friends party', 'Sports & games':'sport playing',
  'NBA':'basketball sports', Football:'soccer world cup sports', 'Formula 1':'f1 racing cars sports',
  'Movie Celebrities':'actors actresses film stars screen', 'TV Stars':'television actors',
  'Historical Figures':'history', 'Scientists & Inventors':'science', 'Famous people':'celebrities',
  Jobs:'work professions occupations careers', Animals:'wildlife creatures pets',
  'Film Directors':'movies cinema filmmakers', Olympians:'olympics sports athletes',
  'Bands & Duos':'music bands groups musicians',
  'Chart hits':'music songs pop', Albums:'music recordings', Bands:'music groups',
  Directors:'movies film', Movies:'cinema film actors', Oscars:'academy awards movies film',
  'TV shows':'television series', 'World cities':'geography', Capitals:'geography countries',
  Flags:'picture image visual geography countries world flags', 'Country outlines':'picture image visual geography maps countries shapes silhouettes',
  'World travel':'geography countries', Islands:'geography', Landmarks:'geography architecture buildings',
  'Human body':'biology anatomy science', 'Born the same year':'history birthdays',
  'Video games':'gaming', 'Word meanings':'words language dictionary', 'Nobel Prizes':'history science',
  Science:'space astronomy physics technology', Sport:'tennis', World:'countries flags geography',
  Food:'cooking drinks', 'World food':'cooking dishes cuisine', Puzzles:'logic riddles math', Culture:'art',
  Vocabulary:'words language', 'Internet domains':'computers websites', 'Everyday objects':'inventions',
  Literature:'books novels', Olympics:'sports tennis', 'US cities':'geography america',
}

type Props={
  room:Room
  value:Selection
  rounds:number
  mixed:boolean
  difficulty?:Difficulty
  busy:boolean
  close:()=>void
  apply:(selection:Selection)=>void
  embedded?:boolean
}

export default function Categories({room,value,rounds,mixed,busy,close,apply,embedded,difficulty=room.difficulty}:Props){
  const [picked,choose]=useState(value.topics)
  const [random,setRandom]=useState(value.randomCategory)
  const [widen,setWiden]=useState(value.widen)
  const [query,search]=useState('')
  const [review,showPicked]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  const [opener]=useState(()=>document.activeElement)
  useEffect(()=>()=>{if(opener instanceof HTMLElement)opener.focus({preventScroll:true})},[opener])
  // On phone browsers the software keyboard can cover a centered dialog
  // without changing CSS viewport units. Keep Apply beside the results.
  useLayoutEffect(()=>{
    const dialog=input.current?.closest('dialog')
    if(!dialog)return
    const viewport=window.visualViewport
    const resize=()=>{
      const height=Math.floor(viewport?.height??window.innerHeight)
      const small=window.innerWidth<540&&height<=500&&(viewport?.scale??1)===1
      dialog.toggleAttribute('data-short',small)
      if(small){
        dialog.style.setProperty('--picker-height',height+'px')
        dialog.style.setProperty('--picker-top',(viewport?.offsetTop??0)+'px')
      }
    }
    resize()
    window.addEventListener('resize',resize)
    viewport?.addEventListener('resize',resize)
    viewport?.addEventListener('scroll',resize)
    return ()=>{
      window.removeEventListener('resize',resize)
      viewport?.removeEventListener('resize',resize)
      viewport?.removeEventListener('scroll',resize)
    }
  },[])
  const {game}=room
  const trivia=game==='quiz'||game==='vault'
  const all=topicsAtLevel(room.deck!.topics,difficulty??'mixed')
  const standard=all.filter(t=>inMix(game,t.name))
  const totalFresh=standard.reduce((total,t)=>total+t.fresh,0)
  const cards=picked.length?all.filter(t=>picked.includes(t.name)):standard
  const fresh=cards.reduce((sum,t)=>sum+t.fresh,0)
  const size=cards.reduce((sum,t)=>sum+t.size,0)
  const noun=trivia?'questions':game==='relay'?'scenes':game==='mime'?'actions':game==='flip'||game==='potato'?'cards':game==='auction'?'lots':game==='receipt'?'prices':
    game==='identity'?'identities':game==='intro'?'tunes':game==='mood'?'situations':room.closeWords?'word pairs':'words'
  const players=Math.max(games[game].min,room.players.filter(p=>p.connected&&!p.resting).length)
  const turns=game==='relay'||game==='brain'?players:rounds
  const needed=game==='identity'?rounds*players:mixed?Math.floor(turns/2):turns
  const term=query.trim().toLowerCase()
  const lead=game==='flip'?['Celebrities','Movies','Animals','Sports','Voices & accents','Actions','Food & drink','Jobs']:
    trivia?['General knowledge','Family','Odd but true','Movies','TV shows','Music','Science','History','Animals','Food','Football','NBA','Video games','Famous people']:
    game==='draw'?['Junior','Silly scenes','Animals','Food & drink']:
    game==='mime'?['Animal moves','Awkward moments','Make-believe','Sports']:
    game==='describe'?['At home','Animals','Food & drink','Social life']:
    game==='relay'?['Pet mischief','Little disasters','Food on the loose','Party tricks']:
    game==='identity'?['Celebrities','Movie Celebrities','Historical Figures','Animals','Jobs']:[]
  if(inHolidaySeason())lead.unshift(holidayTopic)
  const priority=(name:string)=>lead.includes(name)?lead.indexOf(name):lead.length
  const described=(name:string)=>' '+name.toLowerCase()+' '+(keywords[name]??'')
  // Match the start of a word, so "cars" doesn't find Oscars.
  const matching=(text:string)=>all.filter(t=>described(t.name).includes(' '+text))
  const typed=matching(term)
  // Forgive a slip such as "sceince" before saying nothing matches.
  const meant=typed.length?undefined:respell(term,all.flatMap(t=>described(t.name).split(' ')))
  const results=review?cards:(meant?matching(meant):[...typed])
    .sort((a,b)=>priority(a.name)-priority(b.name))
  function automatic(randomCategory:boolean){
    choose([])
    setRandom(randomCategory)
    setWiden(false)
    showPicked(false)
    search('')
  }
  function toggle(name:string){
    const next=picked.includes(name)?picked.filter(t=>t!==name):[...picked,name]
    if(!next.length||(next.length===standard.length&&next.every(topic=>inMix(game,topic))))return automatic(false)
    choose(next)
    setRandom(false)
  }
  const offer=trivia&&picked.length>0&&totalFresh>fresh
  const party=freshParty(cards)
  const specialists=trivia&&picked.length>0&&party<fresh
  const canMix=offer&&specialists&&freshParty(standard)>party
  const next={topics:picked,randomCategory:random,widen:offer&&widen}
  const compact=['auction','potato','receipt'].includes(game)&&all.length<=6
  return <Modal className={'category-picker'+(game==='flip'?' flip-picker':compact?' compact-picker':'')} close={close}>
    <ModalTitle>{mixed?'Built-in categories':'Categories'}</ModalTitle>
    <div className="category-modes">
      <button aria-pressed={!random&&!picked.length} onClick={()=>automatic(false)}>
        <Shuffle/><span>{game==='flip'||winterOptIn(game)?'Party mix':'Mix all'}<small>{standard.length} categories</small></span>
      </button>
      <button aria-pressed={random} onClick={()=>automatic(true)}>
        <Dices/><span>Random category<small>One per game</small></span>
      </button>
    </div>
    {game==='flip'&&!room.family&&<p className="flip-adult-note">18+ cards are opt-in only.</p>}
    <div className="category-tools">
      <span>{game==='auction'?'Pick one or mix both':difficulty&&difficulty!=='mixed'?difficultyLabels[difficulty]+' questions':'Pick one or more'}</span>
      {picked.length>0&&!compact&&<button aria-label={review?'Show all categories':'Review '+picked.length+' selected'} aria-pressed={review} onClick={()=>{showPicked(!review);search('')}}>
        {review?'Show all':picked.length+' selected'}
      </button>}
    </div>
    {!compact&&<div className="search-field">
      <Search/>
      <input type="search" ref={input} placeholder="Search categories" aria-label="Search categories"
        value={query} onChange={e=>{search(e.target.value);showPicked(false)}}/>
      {query&&<button aria-label="Clear search" onClick={()=>{search('');input.current?.focus()}}><X/></button>}
    </div>}
    <div className="category-list" role="group" aria-label="Choose categories">
      {results.map(({name,fresh,size})=>{
        const active=picked.includes(name)
        return <button key={name} aria-pressed={active} onClick={()=>toggle(name)}>
          <span>{name}</span>
          <small>{game==='auction'&&(name==='Real auctions'?'USD · ':'Coins · ')}{fresh?fresh.toLocaleString()+' new':size.toLocaleString()+' seen'}</small>
          <i>{active&&<Check/>}</i>
        </button>
      })}
      {!results.length&&<p role="status">No matching categories</p>}
    </div>
    {offer&&<label className="category-widen">
      <input type="checkbox" checked={widen} onChange={e=>setWiden(e.target.checked)}/>
      <span>{difficulty==='adaptive'?'Mix in other topics when a level runs low':
        canMix?'Mix in other topics before specialist questions':'Use other categories when these run out'}</span>
    </label>}
    <div className="category-footer">
      <div aria-live="polite">
        <strong>{categoryLabel(next,game)}</strong>
        <small>{random?'Chosen at game start':size<needed?'Pick more to avoid repeats':
          fresh<needed&&!(offer&&widen)?(fresh?fresh+' new before repeats':'Reshuffles on replay'):
          specialists&&specialistRisk(cards,difficulty,needed)?(canMix&&widen?'Other topics fill in':
            difficulty==='adaptive'?'Specialist questions possible':'Includes specialist questions'):
          fresh.toLocaleString()+' new '+noun}</small>
      </div>
      <button className="primary" disabled={busy} onClick={()=>apply(next)}>{embedded?'Done':'Apply'}</button>
    </div>
  </Modal>
}
