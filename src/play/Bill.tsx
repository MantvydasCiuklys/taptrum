import {useState} from 'react'
import {ArrowLeftRight,Check,CheckCircle2,Clapperboard,CornerUpLeft,LockKeyhole,MoonStar,Send,Sunrise,Trophy,X} from 'lucide-react'
import {pictureName} from '../../shared/plot.mjs'
import {Face,type Props} from '../players'
import type {Room} from '../protocol'
import {useDraft} from './useDraft'
import {returnSends} from './returnKey'
import {useLastCall} from './useLastCall'
import {useVisibleAction} from './controls'
import {warmups} from './billWarmups'
import './bill.css'

type View={room:Room}
type Pair=[number,number]
const sides=[0,1] as const
const names=['Dawn','Dusk']
const marks=[Sunrise,MoonStar]
const theme=(side:number)=>side===0?'bill-dawn':'bill-dusk'
const image=(id:string)=>'/plot/'+id+'.svg'

function Team({room,side}:View&{side:number}){
  const crew=room.bill!.crews[side]
  const Mark=marks[side]
  return <span className={'bill-team '+theme(side)}>
    <Mark aria-hidden="true"/>{names[side]}
    {crew.members.includes(room.me)&&<small>You</small>}
    <b role="img" aria-label={crew.score+(crew.score===1?' point':' points')}>
      {crew.score}<span>{crew.score===1?' pt':' pts'}</span>
    </b>
  </span>
}

function Roster({room,side,final=false}:View&{side:number;final?:boolean}){
  const crew=room.bill!.crews[side]
  const writing=room.stage==='write'&&!final
  const director=room.players.find(p=>p.id===crew.director)
  return <section className={'bill-roster '+theme(side)}>
    <Team room={room} side={side}/>
    {!writing&&!final&&<h2 dir="auto">{crew.title}</h2>}
    {!final&&director&&<div className="bill-director">
      <span><Clapperboard/>Director</span>
      <Face player={director} small/>
      {writing&&<small className={crew.ready?'ready':''}>
        {crew.ready?<><Check/>Title in</>:'Writing…'}
      </small>}
    </div>}
    {(writing||final)&&<div className="bill-members">
      {crew.members.map(id=>{
        const member=room.players.find(player=>player.id===id)
        if(!member||(!final&&id===crew.director))return null
        return <Face key={id} player={member} small/>
      })}
    </div>}
  </section>
}

function Artwork({picture,n}:{picture:string;n:number}){
  return <>
    <img src={image(picture)} alt={pictureName(picture)} draggable={false}/>
    <b className="bill-index">{n+1}</b>
  </>
}

type GridProps=View&{matches?:Pair;active?:number;pick?:(slot:number)=>void;busy?:boolean;trial?:number}
function Posters({room,matches,active,pick,busy,trial}:GridProps){
  return <div className="bill-posters" role="group" aria-label="Movie posters">
    {room.bill!.pictures.map((picture,n)=>{
      const team=matches?.indexOf(n)??-1
      const Mark=marks[team]
      const assigned=team>=0
      const label='Poster '+(n+1)+', '+pictureName(picture)+(assigned?', '+names[team]+' pick':'')
      const classes='bill-poster'+(assigned?' paired '+theme(team):'')+(trial===n?' tried':'')
      const art=<>
        <Artwork n={n} picture={picture}/>
        {assigned&&<span className="bill-seal"><Mark aria-hidden="true"/></span>}
      </>
      return pick?<button type="button" key={picture} className={classes} aria-label={label}
        aria-pressed={trial===n||team===active} disabled={busy||assigned&&team!==active}
        onClick={()=>pick(n)}>{art}</button>:
        <div key={picture} className={classes} role="img" aria-label={label}>{art}</div>
    })}
  </div>
}

// This view is also used by the audience while the directors are writing.
// It never uses a target, a suggestion or a title before matching begins.
function Marquee({room}:View){
  const writing=room.stage==='write'
  const host=room.me==='host'
  const [trial,tryPoster]=useState<number>()
  const {pictures}=room.bill!
  const seat=room.players.findIndex(p=>p.id===room.me)
  // Pick from the public posters alone. The directors' actual assignments
  // play no part in the warm-up, even if a director has finished writing.
  const example=(seat+room.round)%pictures.length
  const title=writing&&!host&&!room.practice&&seat>=0?warmups[pictures[example]]:undefined
  const solved=trial===example
  return <div className={'bill-marquee'+(solved?' solved':'')}>
    {title?<header className="bill-warmup">
      <strong>Optional warm-up · Directors are writing</strong>
      <h1>“{title}”</h1>
      <p role="status">{solved?'You got it! The real titles come next.':
        trial===undefined?'Tap the poster that fits this practice title.':'Try another poster.'}</p>
    </header>:<header>
      <h1>{writing?'Study the posters':'Match the titles'}</h1>
      <p>{writing?host?'Each director is naming a secret poster.':
        'When both titles are in, match each one to a poster.':
        'Choose different posters on your phone. Directors only guess the other crew’s title.'}</p>
    </header>}
    <div className="bill-lineup">
      <Roster room={room} side={0}/>
      <Posters room={room} pick={title?tryPoster:undefined} trial={trial} busy={solved}/>
      <Roster room={room} side={1}/>
    </div>
  </div>
}

function Direct({room,action,busy,side}:Props&{side:number}){
  const {pictures,crews}=room.bill!
  const {target,ideas=[],ready,title}=crews[side]
  const [draft,write]=useDraft(room)
  const text=draft.trim()
  const send=()=>{if(text&&!busy&&!ready)action({type:'title',text,round:room.round})}
  useLastCall(room,target===undefined||!!ready,send)
  if(target===undefined)return <Marquee room={room}/>
  return <div className={'bill-write '+theme(side)}>
    <div className="bill-scores">{sides.map(i=><Team room={room} side={i} key={i}/>)}</div>
    {ready?<div className="bill-sent">
      <span><CheckCircle2/>Title sent</span>
      <h1 dir="auto">{title}</h1>
      <Posters room={room} matches={side===0?[target,-1]:[-1,target]}/>
      <p>Next you’ll guess the poster for {names[1-side]}’s title.</p>
    </div>:<form onSubmit={e=>{
      e.preventDefault()
      send()
    }}>
      <div className="bill-secret">
        <div className="bill-poster"><Artwork n={target} picture={pictures[target]}/></div>
        <div>
          <span><LockKeyhole/>{names[side]} director</span>
          <h1>Name this film</h1>
          <p>Avoid picture names, colors and numbers.</p>
        </div>
      </div>
      <div className="bill-input">
        <textarea {...returnSends} value={draft} maxLength={48} aria-label="Film title" placeholder="Type a film title"
          dir="auto" disabled={busy} rows={2} onChange={e=>write(e.target.value.replace(/[\r\n]+/g,' '))}/>
        <span>{draft.length}/48</span>
      </div>
      {!!ideas.length&&<div className="bill-ideas">
        <span>Or tap an idea</span>
        {ideas.map(idea=><button key={idea} type="button" disabled={busy}
          aria-pressed={text===idea} onClick={()=>write(idea)}>
          <span dir="auto">{idea}</span>{text===idea?<Check/>:<CornerUpLeft/>}
        </button>)}
      </div>}
      <button className="primary" disabled={busy||!text}>Send title<Send/></button>
    </form>}
  </div>
}

function Ballot({room,action,busy,director}:Props&{director:number}){
  const {crews,ballot}=room.bill!
  const [draft,save]=useDraft(room)
  const read=(i:number)=>/^[0-5]$/.test(draft[i])?Number(draft[i]):-1
  const picks:Pair=ballot?[...ballot]:[read(0),read(1)]
  const [active,activate]=useState<number>(()=>director===0||director<0&&picks[0]>=0&&picks[1]<0?1:0)
  const locked=!!ballot
  const directing=director>=0
  const matches:Pair=[...picks]
  // The director sees their own poster but the ballot must leave it blank.
  if(directing){
    picks[director]=-1
    matches[director]=crews[director].target??-1
  }
  const complete=sides.every(i=>i===director||picks[i]>=0)&&matches[0]!==matches[1]
  const submit=useVisibleAction<HTMLDivElement>(complete&&!locked)
  const lock=()=>{if(complete&&!locked&&!busy)action({type:'matchPosters',round:room.round,picks})}
  useLastCall(room,locked,lock)
  const store=(pair:Pair)=>save(pair.map(n=>n<0?'-':String(n)).join(''))
  function pick(n:number){
    const other=1-active
    if(locked||busy||n===matches[other])return
    const pair:Pair=[...picks]
    pair[active]=n
    store(pair)
    if(matches[other]<0)activate(other)
  }
  return <div className="bill-ballot">
    <h1>{locked?directing?'Pick locked in':'Picks locked in':directing?'Match the other film':'Match the titles'}</h1>
    <div className="bill-titles" role="group" aria-label="Film titles">
      {sides.map(i=>{
        const own=i===director
        const chosen=matches[i]
        const current=i===active&&!locked
        return <button key={i} className={'bill-film '+theme(i)+(current?' active':'')}
          disabled={busy||locked||own} onClick={()=>activate(i)} aria-pressed={current}>
          <span className="bill-film-copy">
            <Team room={room} side={i}/>
            <strong dir="auto">{crews[i].title}</strong>
          </span>
          <span className="bill-choice">
            {own&&<LockKeyhole aria-label="Your film"/>}
            {chosen>=0?'#'+(chosen+1):'?'}</span>
        </button>
      })}
    </div>
    <p className={'bill-instruction '+theme(active)} role="status">
      {locked?<><CheckCircle2/>Waiting for the other votes</>:complete?
        directing?'Tap another poster to change your pick.':'Tap a title to edit its pick.':
        'Pick a poster for '+names[active]+'’s title.'}
    </p>
    <Posters room={room} matches={matches} active={active} busy={busy} pick={locked?undefined:pick}/>
    {!locked&&<div ref={submit} className="bill-submit">
      {complete&&!directing&&<button className="secondary" disabled={busy}
        onClick={()=>store([picks[1],picks[0]])}><ArrowLeftRight/>Swap</button>}
      <button className="primary" disabled={!complete||busy}
        onClick={lock}>
        {directing?'Lock in pick':'Lock in picks'}<Check/>
      </button>
    </div>}
  </div>
}

function Votes({votes:[correct,total]}:{votes:Pair}){
  const passed=total>0&&correct*2>=total
  return <td><span className={passed?'hit':''} role="img" aria-label={correct+' of '+total+' matched'}>
    {correct}/{total}{passed?<Check/>:<X/>}
  </span></td>
}

function Reveal({room}:View){
  const {crews,pictures,ballot}=room.bill!
  return <div className="bill-reveal">
    <div className="bill-pair">{sides.map(side=>{
      const crew=crews[side]
      const target=crew.target!
      const pick=ballot?.[side]
      const mine=room.me===crew.director
      return <article className={theme(side)} key={side}>
        <Team room={room} side={side}/>
        <div className="bill-poster"><Artwork n={target} picture={pictures[target]}/></div>
        <div className="bill-movie">
          <h2 dir="auto">{crew.title}</h2>
          {room.me!=='host'&&<p className={pick===target?'hit':''}>
            {mine?'Your film':pick===undefined?'No pick':<>
              {pick===target?<CheckCircle2/>:<X/>}You picked #{pick+1}
            </>}
          </p>}
        </div>
      </article>
    })}</div>
    <table className="bill-tally" aria-label="Points this round">
      <thead><tr><th>Crew</th><th>Own film</th><th>Other film</th><th>Points</th></tr></thead>
      <tbody>{sides.map(side=>{
        const crew=crews[side]
        const Mark=marks[side]
        return <tr className={theme(side)} key={side}>
          <th scope="row"><span><Mark/>{names[side]}</span></th>
          <Votes votes={crew.home??[0,0]}/><Votes votes={crew.away??[0,0]}/>
          <td>+{crew.gain??0}</td>
        </tr>
      })}</tbody>
    </table>
    <p>Get at least half the votes right to earn 2 points for your own film or 1 for the other.</p>
  </div>
}

export function BillResult({room}:View){
  const [dawn,dusk]=room.bill!.crews
  const winner=dawn.score===dusk.score?-1:dawn.score>dusk.score?0:1
  return <section className="bill bill-result">
    <Trophy className="trophy"/>
    <h1>{winner<0?'It’s a tie!':names[winner]+' wins!'}</h1>
    <p>Double Bill · Final scores</p>
    <div className="bill-pair">{sides.map(i=><Roster key={i} room={room} side={i} final/>)}</div>
  </section>
}

export default function Bill(props:Props){
  const {room}=props
  const director=room.bill!.crews.findIndex(team=>team.director===room.me)
  return <section className="bill">
    {room.phase==='reveal'?<Reveal room={room}/>:
      room.me==='host'?<Marquee room={room}/>:
      room.stage==='vote'?<Ballot {...props} director={director}/>:
      director>=0?<Direct {...props} side={director}/>:<Marquee room={room}/>}
  </section>
}
