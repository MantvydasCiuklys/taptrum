import {startOver} from './startOver'
import {useId,useState} from 'react'
import {ArrowRight,Check,CheckCircle2,Lightbulb,MicOff,RotateCcw,X} from 'lucide-react'
import {skyHits,validSkyOrder} from '../../shared/sky.mjs'
import type {Props} from '../players'
import type {Room,SkyCard,SkyPuzzle} from '../protocol'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import './sky.css'

const names=['Sun','Moon','Star']
const columns=['left','middle','right']
const colors=[
  ['#fff8b1','#ffcf5c','#ff9131'],
  ['#f3eaff','#c5acff','#9062fa'],
  ['#ddffff','#75edff','#229edf'],
]
const tone=(symbol:number)=>' sky-suit-'+symbol
const glint='M0 -6Q.6 -.7 5 0Q.6 .7 0 6Q-.6 .7 -5 0Q-.6 -.7 0 -6'

// The faces share a silhouette at every size, from the result chips to the
// large target on the TV. Each inline gradient also works in a second pane.
function Glyph({symbol}:{symbol:number}){
  const id=useId()
  const [light,body,edge]=colors[symbol]
  return <svg viewBox="0 0 100 100" className="sky-glyph" aria-hidden="true" fill={'url(#'+id+')'}>
    <defs>
      <radialGradient id={id} cx=".29" cy=".2" r=".86">
        <stop stopColor={light}/><stop offset=".57" stopColor={body}/><stop offset="1" stopColor={edge}/>
      </radialGradient>
    </defs>
    {symbol===0?<g>
      {Array.from({length:12},(_,i)=><path key={i} transform={'rotate('+i*30+' 50 50)'}
        d="M48.4 4Q50 -1 51.6 4L55.3 15Q56 17.7 53 17.7H47Q44 17.7 44.7 15Z" fill="#ffcb56"/>)}
      <circle cx="50" cy="50" r="27.5"/>
      <path d="M29 46Q32 33 44 30" fill="none" stroke="#fff9cf" strokeWidth="3.2" strokeLinecap="round"/>
    </g>:symbol===1?<g>
      <path d="M58 8C61 8.8 61 11 58.5 12.7A30 30 0 0 0 89.2 64Q95 61 92 67A44 44 0 1 1 58 8Z"/>
      <path d="M16 48A37 37 0 0 1 39 17" fill="none" stroke="#fcf5ff" strokeWidth="4" strokeLinecap="round"/>
      <path d={glint} transform="translate(75 31) scale(2.48)" fill="#e8daff"/>
      <path d={glint} transform="translate(60 46)" fill="#bdaeff"/>
    </g>:<g>
      <path d="M45 8Q50 -2 55 8L67 31L92 35Q102 37 94 45L76 62L80 87Q82 97 72 92L50 80L28 92Q18 97 20 87L24 62L6 45Q-2 37 8 35L33 31Z"/>
      <path d="M50 52L50 80L72 92Q82 97 80 87L76 62L94 45Q102 37 92 35Z" fill="#087bb8" opacity=".19"/>
      <path d="M50 5L50 52L33 31L45 8Q47 4 50 4ZM50 52L24 62L20 87Q19 92 22 93Z" fill="#efffff" opacity=".35"/>
    </g>}
  </svg>
}

function Emblem({symbol}:{symbol:number}){
  return <span className="sky-emblem" aria-hidden="true">
    <svg className="sky-dial" viewBox="0 0 150 150" fill="none">
      <g stroke="currentColor">
        <circle cx="75" cy="75" r="62" opacity=".33"/>
        <circle cx="75" cy="75" r="67" opacity=".4" strokeDasharray="1 6" strokeWidth="2.5"/>
      </g>
      <g fill="currentColor">
        <path d={glint} transform="translate(75 12) scale(1.42)"/>
        <path d={glint} transform="translate(75 138)"/>
        <path d={glint} transform="translate(23 113) scale(.8)"/>
        <path d={glint} transform="translate(128 39)"/>
        <circle cx="11" cy="67" r="2"/><circle cx="134" cy="94" r="2"/>
      </g>
    </svg>
    <Glyph symbol={symbol}/>
  </span>
}

function Targets({targets,tops}:{targets:number[];tops?:SkyCard[]}){
  return <div className="sky-row sky-targets" role="group" aria-label="Target symbols">
    {targets.map((symbol,i)=>
      <div key={i} className={'sky-target'+tone(symbol)+(tops?.[i]?.symbol===symbol?' lit':'')}
        role="img" aria-label={columns[i]+' target, '+names[symbol]}>
        <Emblem symbol={symbol}/>
        <strong>{names[symbol]}</strong>
      </div>)}
  </div>
}

function Face({card}:{card:SkyCard}){
  return <><b>{card.number}</b><Glyph symbol={card.symbol}/><span>{names[card.symbol]}</span></>
}

type RowProps={title:string;cards:SkyCard[];targets?:number[];mine?:SkyCard[]}

function CardRow({title,cards,targets,mine}:RowProps){
  return <div className="sky-cards">
    <h2>{title}</h2>
    <div className="sky-row">
      {cards.map((card,i)=>{
        const hit=targets?.[i]===card.symbol
        return <div key={i}>
          <div className={'sky-chip'+tone(card.symbol)}>
            <Face card={card}/>
            {targets&&<span className={'sky-verdict '+(hit?'hit':'miss')}>
              {hit?<Check aria-label="Match"/>:<X aria-label="Miss"/>}
            </span>}
          </div>
          {mine&&<small className={mine[i].number===card.number?'sky-winning':''}>
            {mine[i].number===card.number?'Your card':'Yours · '+mine[i].number}
          </small>}
        </div>
      })}
    </div>
  </div>
}

function Header({sky,retry}:{sky:SkyPuzzle;retry:boolean}){
  return <header className="sky-heading">
    <h1>{retry?'One more try':'Match the sky together'}</h1>
    <p>Highest card wins<span className="sky-each"> each column</span> <span>· Cards 1–{sky.max}</span></p>
  </header>
}

function Board({room}:{room:Room}){
  const sky=room.sky!
  const retry=room.stage==='retry'
  const watching=room.me!=='host'
  return <div className={'sky-board'+(retry?' retry':'')}>
    <Header sky={sky} retry={retry}/>
    <Targets targets={sky.targets}/>
    {retry&&sky.first&&<CardRow title="First try · Highest cards" cards={sky.first} targets={sky.targets}/>}
    <p className="sky-direction"><MicOff/>{watching?
      <>Cards were dealt while you were away. {room.round<room.total?'Stay connected for the next round.':'Watch the last hand.'}</>:
      retry?'Check your phone for a clue. Keep it to yourself.':
      'Play in silence. Place one card under each symbol on your phone.'}</p>
  </div>
}

function handInOrder(hand:SkyCard[],order:string){
  return [...order].map(key=>hand[Number(key)])
}

const empty='---'
function readDraft(text:string){
  const played=text.replaceAll('-','')
  return /^[0-2-]{3}$/.test(text)&&new Set(played).size===played.length?text:empty
}

function Arrange({room,action,busy}:Props){
  const [draft,save]=useDraft(room)
  const [column,choose]=useState<number>()
  const sky=room.sky!
  const {targets,first,clue,previous}=sky
  const hand=sky.hand!
  const retry=room.stage==='retry'
  const locked=typeof room.answer==='string'
  const slots=locked?String(room.answer):readDraft(draft)
  const open=column!==undefined&&slots[column]==='-'?column:slots.indexOf('-')
  const same=retry&&slots===empty&&previous
  const last=open>=0&&slots.indexOf('-')===slots.lastIndexOf('-')
  const value=same||(last?slots.replace('-', [...'012'].find(n=>!slots.includes(n))!):slots)
  const ready=validSkyOrder(value)
  const lock=()=>{if(ready&&!locked&&!busy)action({type:'answer',round:room.round,value})}
  useLastCall(room,locked,lock)
  const hinted=clue&&slots[clue.slot]===String(clue.index)
  const before=previous?handInOrder(hand,previous):undefined
  const best=hand.find(card=>card.number===sky.max)

  // A returned card opens just its own slot. A clue can also fill the
  // middle or right slot first without shifting an earlier placement.
  function tap(index:number){
    if(locked||busy)return
    const key=String(index)
    const old=slots.indexOf(key)
    if(old>=0){
      save(slots.replace(key,'-'))
      choose(old)
    }else if(open>=0){
      save(slots.slice(0,open)+key+slots.slice(open+1))
      choose(undefined)
    }
  }
  function applyClue(){
    if(!clue||busy||locked)return
    const key=String(clue.index)
    // Start from the first attempt if no edits have been made. A clue
    // swaps the two affected cards but never submits the hand.
    const baseline=same||slots
    const old=baseline.indexOf(key)
    const next=[...baseline]
    if(old>=0)next[old]=next[clue.slot]
    next[clue.slot]=key
    save(next.join(''))
    choose(undefined)
  }
  return <div className={'sky-play'+(retry?' retry':'')}>
    <Header sky={sky} retry={retry}/>
    <Targets targets={targets}/>
    {retry&&first&&<CardRow title="First try · Highest cards" cards={first} targets={targets} mine={before}/>}
    {locked?<p className="sky-locked" role="status"><CheckCircle2/>Cards locked in</p>:<>
      {retry&&clue&&<button className={'sky-clue'+(hinted?' used':'')} disabled={busy||hinted} onClick={applyClue}>
        <Lightbulb/>
        <span>{hand[clue.index].number} {names[hand[clue.index].symbol]}</span>
        <ArrowRight aria-label="in"/>{columns[clue.slot]} column
        <strong>{hinted?<><Check/>Placed</>:'Use clue'}</strong>
      </button>}
      <div className="sky-row sky-slots" role="group" aria-label="Your placements">
        {[...slots].map((key,i)=>{
          const card=key==='-'?undefined:hand[Number(key)]
          return card?
            <button key={i} className={'sky-chip'+tone(card.symbol)} disabled={busy}
              aria-label={'Return '+card.number+' '+names[card.symbol]+' from '+columns[i]+' column'}
              onClick={()=>tap(Number(key))}><Face card={card}/></button>:
            <button key={i} className={'sky-blank'+(open===i?' next':'')} disabled={busy}
              aria-label={'Choose '+columns[i]+' column for '+names[targets[i]]}
              aria-pressed={open===i} onClick={()=>choose(i)}>{columns[i]}</button>
        })}
      </div>
      <p className="sky-guide" role="status">
        {open===-1?'Tap a placed card to take it back.':last?'One card left. Tap it or lock in.':
          'Tap a card for the '+columns[open]+' column.'}
      </p>
    </>}
    <div className="sky-row sky-hand" role="group" aria-label={locked?'Cards played':'Your hand'}>
      {(locked?handInOrder(hand,slots):hand).map((card,i)=>{
        const slot=slots.indexOf(String(i))
        const name=card.number+' '+names[card.symbol]
        const face=<Face card={card}/>
        const style='sky-card'+tone(card.symbol)
        return locked?<div className={style} key={card.number}>{face}</div>:
          <button className={style} key={card.number} aria-pressed={slot>=0} disabled={busy}
            aria-label={slot>=0?'Take back '+name+' from '+columns[slot]:'Play '+name+' in '+columns[open]}
            onClick={()=>tap(i)}>{face}</button>
      })}
    </div>
    {!locked&&<div className="sky-actions">
      <button className="secondary" disabled={busy||slots===empty} onClick={e=>{save('');choose(undefined);startOver(e)}}><RotateCcw/>Reset</button>
      <button className={same?'secondary':'primary'} disabled={busy||!ready}
        onClick={lock}>
        {same?'Keep first order':'Lock in cards'}<Check/>
      </button>
    </div>}
    {!retry&&<p className="sky-direction"><MicOff/>{!locked&&best?
      'Your '+best.number+' can’t lose. Match it to '+names[best.symbol]+'.':
      'Play in silence. Match your high cards.'}</p>}
  </div>
}

function Reveal({room}:{room:Room}){
  const {targets,tops,solution,hand,order,first}=room.sky!
  if(!tops)return null
  const hits=skyHits(targets,tops)
  const retry=room.stage==='retry'
  const mine=room.me!=='host'&&hand&&order?handInOrder(hand,order):undefined
  const played=hand&&typeof room.answer==='string'?handInOrder(hand,room.answer):undefined
  return <div className="sky-reveal">
    <header className="sky-heading">
      <h1>{hits===3?'Perfect sky!':hits+' of 3 matched'}</h1>
      <p>{retry&&first?'First try '+skyHits(targets,first)+'/3 · Second try '+hits+'/3':
        hits===3?'All three matched on the first try':'First try'}</p>
    </header>
    <Targets targets={targets} tops={tops}/>
    <CardRow title="Highest cards" cards={tops} targets={targets} mine={played}/>
    {solution&&<CardRow title="One solution · Highest cards" cards={solution}/>}
    {mine&&<CardRow title="Your cards for that solution" cards={mine}/>}
  </div>
}

export function SkyResult({room}:{room:Room}){
  const {hits,total,perfect}=room.team!
  return <section className="sky-result">
    <div className="sky-target sky-suit-2 lit"><Emblem symbol={2}/></div>
    <h1>{hits===total?'A perfect sky!':hits+' of '+total+' symbols matched'}</h1>
    <p>{hits===total&&hits+' of '+total+' symbols matched · '}
      {perfect} perfect {perfect===1?'round':'rounds'}</p>
  </section>
}

export default function Sky(props:Props){
  const {room}=props
  const sky=room.sky
  if(!sky)return null
  const playing=room.me!=='host'&&!!sky.hand
  return <section className="sky-stage">
    {room.phase==='reveal'?<Reveal room={room}/>:playing?<Arrange {...props}/>:<Board room={room}/>}
  </section>
}
