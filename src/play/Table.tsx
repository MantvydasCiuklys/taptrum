import {useState,type CSSProperties} from 'react'
import {ArrowLeftRight,Check,CheckCircle2,Eye,EyeOff,List,LockKeyhole,Send,Utensils,WifiOff,X} from 'lucide-react'
import {swappedSeats,tableMet} from '../../shared/table.mjs'
import Avatar from '../Avatar'
import type {Props} from '../players'
import type {Player,Room,TableGoal} from '../protocol'
import {useVisibleAction} from './controls'
import {useDisplayPages} from './useDisplayPages'
import './table.css'

function name(room:Room,id:string){
  return room.players.find(p=>p.id===id)?.name??'Guest'
}

// Avoid two indistinguishable “Alex…” seats on a small screen. The list,
// request and accessible label always use the full name.
function rimName(room:Room,player:Player){
  if(player.id===room.me)return 'You'
  const full=player.name
  const short=(name:string)=>{
    const [first,...rest]=name.split(' ')
    return rest.length?Array.from(first).slice(0,4).join('')+' '+Array.from(rest.at(-1)!)[0]+'.':first
  }
  const peers=room.players.filter(p=>p.id!==player.id&&p.name.slice(0,4).toLowerCase()===full.slice(0,4).toLowerCase())
  const first=full.split(' ')[0]
  let label=peers.length?short(full):first
  if(peers.length&&(label.length>8||peers.some(p=>short(p.name).toLowerCase()===label.toLowerCase()))){
    const letters=Array.from(full)
    label=letters.slice(0,3).join('')+'…'+letters.slice(-3).join('')
  }
  if(label===full)return full
  return <><span className="dinner-full">{full}</span><span className="dinner-short">{label}</span></>
}

function objective(room:Room,goal:TableGoal){
  const pair=goal.pair.includes(room.me)?
    'You and '+name(room,goal.pair.find(id=>id!==room.me)!):
    goal.pair.map(id=>name(room,id)).join(' and ')
  return pair+(goal.together?' must sit together.':' must sit apart.')
}

// A locked player can still negotiate out loud. Suggest a legal swap
// using only their own goal and the seating plan everyone already sees.
function coaching(room:Room,hidden:boolean){
  const {goal,seats}=room.table!
  if(hidden||!goal)return 'Keep negotiating out loud. Only the final seats count.'
  const open=room.players.filter(p=>seats.includes(p.id)&&p.connected&&!p.answered)
  const partners=open.filter(p=>goal.pair.includes(p.id))
  if(!partners.length)return 'Neither guest can move right now. Watch the remaining deals.'
  if(goal.met)return 'Talk your guests into staying put. Only the final seats count.'
  for(const guest of partners){
    const other=open.find(p=>p.id!==guest.id&&tableMet(swappedSeats(seats,p.id,guest.id),goal))
    if(other)return 'Try talking '+guest.name+' and '+other.name+' into a swap.'
  }
  return 'One swap won’t do it. See who else is open to a deal.'
}

function Secret({room,goal,hidden,hide}:{room:Room;goal:TableGoal;hidden:boolean;hide:(value:boolean)=>void}){
  const allies=goal.allies.filter(id=>id!==room.me)
  return <div className="dinner-secret">
    <button onClick={()=>hide(!hidden)} aria-expanded={!hidden} aria-label={hidden?'Show private goal':'Hide private goal'}>
      <LockKeyhole/>Private goal
      <span>{hidden?<><Eye/>Show</>:<><EyeOff/>Hide</>}</span>
    </button>
    {!hidden&&<>
      <h1>{objective(room,goal)}</h1>
      <div>
        <span>{allies.length===1?'Ally':'Allies'} · {allies.map(id=>name(room,id)).join(' & ')}</span>
        <strong className={goal.met?'met':''} role="status">{goal.met&&<Check/>}{goal.met?'Met for now':'Not yet'}</strong>
      </div>
    </>}
  </div>
}

function SwapPreview({room,id,hidden,short=false}:{room:Room;id:string;hidden:boolean;short?:boolean}){
  const {seats,goal}=room.table!
  const after=swappedSeats(seats,room.me,id)
  const position=after.indexOf(room.me)
  const before=name(room,after[(position+after.length-1)%after.length])
  const next=name(room,after[(position+1)%after.length])
  const met=goal&&tableMet(after,goal)
  const status=met?(goal?.met?'Keeps your goal':'Meets your goal'):(goal?.met?'Breaks your goal':'Goal still unmet')
  if(short&&hidden)return null
  return <span className="dinner-preview">
    {!short&&<span>You’d sit between {before} and {next}.</span>}
    {!hidden&&goal&&<b className={met?'met':goal.met?'risk':''}>
      {met&&<CheckCircle2/>}{status}
    </b>}
  </span>
}

// Lay out the long edges separately so adjacent guests never bunch up at
// the ends. Turn the long axis upright for a crowded table on a narrow phone.
function place(i:number,total:number):CSSProperties{
  const top=Math.ceil((total-2)/2)
  function at(index:number){
    if(index===0)return [10,50]
    if(index===top+1)return [90,50]
    const above=index<=top
    const count=above?top:total-top-2
    const column=above?index-1:total-index-1
    const offset=(column-(count-1)/2)*Math.min(30,64/Math.max(1,count-1))
    const rise=37-12*(offset/32)**2
    return [50+offset,50+(above?-rise:rise)]
  }
  const [x,y]=at((i+Math.ceil(top/2))%total)
  const [u,v]=at(i)
  return {'--seat-x':x+'%','--seat-y':y+'%','--tall-x':100-v+'%','--tall-y':u+'%',
    '--rim-width':(y===50||top<5?20:16)+'%'} as CSSProperties
}

type SeatProps={
  room:Room; busy:boolean; selected?:string
  available:(p:Player)=>boolean
  choose:(id:string)=>void
}

function Seats({room,selected,busy,available,choose}:SeatProps){
  const {seats,goals=[],swaps}=room.table!
  const [list,setList]=useState(false)
  const reveal=room.phase==='reveal'
  const personal=room.me!=='host'
  const guest=personal&&!reveal
  const rows=list&&personal
  const requests=guest?room.table!.incoming??[]:[]
  const asked=guest?room.table!.outgoing?.to:undefined
  const settled=room.players.filter(p=>seats.includes(p.id)&&p.answered).length
  const count=reveal?goals.filter(g=>g.met).length:settled
  const of=reveal?goals.length:seats.length
  const last=swaps.at(-1)
  return <>
    <div className={'dinner-board'+(seats.length>8?' crowded':'')+(rows?' seat-list':'')}>
      <div className="dinner-top">
        <div aria-live="polite">
          {!personal&&<Utensils aria-hidden="true"/>}
          <b>{count} / {of}</b>
          <span>{reveal?'goals met':'locked'}</span>
          {personal&&<button className="dinner-toggle" onClick={()=>setList(!list)}
            aria-label={rows?'Show seating diagram':'Show full guest list'}>
            {rows?<><Utensils/>Table</>:<><List/>List</>}
          </button>}
        </div>
      </div>
      <ol aria-label="Guests in clockwise order">
        {seats.map((id,i)=>{
          const p=room.players.find(person=>person.id===id)
          if(!p)return null
          const mine=id===room.me
          const incoming=requests.some(o=>o.from===id)
          const outgoing=asked===id
          const picked=selected===id
          const canPick=available(p)
          const canReview=incoming&&guest
          const Badge=reveal?null:p.answered?LockKeyhole:!p.connected?WifiOff:incoming?ArrowLeftRight:outgoing?Send:picked?Check:null
          const state=reveal?'':p.answered?', locked':!p.connected?', offline':incoming?', offered a swap':outgoing?', waiting for reply':''
          const before=name(room,seats[(i+seats.length-1)%seats.length])
          const after=name(room,seats[(i+1)%seats.length])
          const label=p.name+(mine?', your seat':'')+state+', between '+before+' and '+after+(canReview?'. View request':'')
          return <li key={id} style={place(i,seats.length)}>
            <button title={label} aria-label={label} aria-pressed={canPick?picked:undefined}
              className={[mine?'mine':'',incoming||outgoing?'negotiating':'',picked?'picked':'',
                !reveal&&p.answered?'settled':'',!p.connected?'away':''].join(' ')}
              disabled={busy||!(canPick||canReview)}
              onClick={event=>{
                if(!canReview)return choose(id)
                const request=event.currentTarget.closest('.dinner')?.querySelector<HTMLElement>('[data-offer-from="'+CSS.escape(p.id)+'"]')
                request?.scrollIntoView({block:'nearest'})
                request?.focus({preventScroll:true})
              }}>
              <span className="dinner-chair">
                <Avatar index={p.avatar}/>
                {Badge&&<span className="dinner-badge"><Badge/></span>}
              </span>
              <span className="dinner-name">{rimName(room,p)}
                {rows&&<small>Between {before} and {after}</small>}
              </span>
            </button>
          </li>
        })}
      </ol>
    </div>
    {last&&!reveal&&<p className="dinner-update" aria-live="polite">
      <ArrowLeftRight/> {name(room,last[0])} and {name(room,last[1])} swapped seats.
    </p>}
  </>
}

function Requests({room,busy,action,hidden}:Props&{hidden:boolean}){
  const incoming=room.table!.incoming??[]
  if(!incoming.length)return null
  return <section className="dinner-requests" aria-label="Incoming offers">
    <p aria-live="polite">{incoming.length===1?'Swap request':incoming.length+' swap requests'} · Accepting locks both seats.</p>
    <div>{incoming.map(({from,id})=>{
      const player=room.players.find(p=>p.id===from)
      if(!player)return null
      return <div key={id} data-offer-from={from} tabIndex={-1} role="group" aria-label={player.name+' wants to swap'}>
        <Avatar index={player.avatar} size={30}/>
        <strong>{player.name}<SwapPreview room={room} id={from} hidden={hidden} short/></strong>
        <button disabled={busy} aria-label={'Decline swap with '+player.name} className="secondary"
          onClick={()=>action({type:'table',op:'decline',round:room.round,id})}>Decline</button>
        <button disabled={busy} aria-label={'Accept swap with '+player.name} className="primary"
          onClick={()=>action({type:'table',op:'accept',round:room.round,id})}>Accept</button>
      </div>
    })}</div>
  </section>
}

function Outcome({room}:{room:Room}){
  const {goals=[],swaps}=room.table!
  const title=swaps.length===1?'One seat swap':swaps.length+' seat swaps'
  const mine=(g:TableGoal)=>g.allies.includes(room.me)
  const sorted=[...goals].sort((a,b)=>Number(mine(b))-Number(mine(a)))
  const {visible,index,pages}=useDisplayPages(room,sorted,3,4800)
  const collapse=room.me!=='host'&&visible.length>2&&mine(visible[0])
  const list=(items:TableGoal[])=>items.map(goal=>
      <article key={goal.allies.join('-')} className={mine(goal)?'personal':''}>
        <div><strong>{mine(goal)?'Your group · ':''}{goal.allies.map(id=>name(room,id)).join(' & ')}</strong>
          <span className={goal.met?'met':''}>{goal.met?<CheckCircle2/>:<X/>}{goal.met?'Met':'Missed'}</span>
        </div>
        <p>{objective(room,goal)}</p>
      </article>
    )
  return <div className="dinner-outcome">
    {pages>1&&<p className="dinner-page">Goals · {index+1} / {pages}</p>}
    <div>{list(collapse?visible.slice(0,1):visible)}</div>
    {collapse&&<details className="dinner-others">
      <summary>Other goals ({visible.length-1})</summary>
      {list(visible.slice(1))}
    </details>}
    {swaps.length>0&&(room.display?
      <p className="swap-count">{swaps.length>3?title+' · See swaps on your phone':swaps.map(([a,b])=>name(room,a)+' ⇄ '+name(room,b)).join(' · ')}</p>:
      <details>
        <summary>{title}</summary>
        {swaps.map(([a,b])=><p key={a}>{name(room,a)} <ArrowLeftRight aria-label="swapped with"/> {name(room,b)}</p>)}
      </details>)}
  </div>
}

export default function Table(props:Props){
  const {room,busy,action}=props
  const {round}=room
  const {goal,incoming=[],outgoing,seats}=room.table!
  const [selection,select]=useState<string>()
  const [staying,stay]=useState(false)
  const [hidden,hide]=useState(false)
  const host=room.me==='host'
  const watching=!host&&!seats.includes(room.me)
  const reveal=room.phase==='reveal'
  const locked=room.players.some(p=>p.id===room.me&&p.answered)
  const playing=!host&&!watching&&!reveal&&!locked
  const available=(p:Player)=>playing&&!outgoing&&!p.answered&&p.connected&&p.id!==room.me&&
    seats.includes(p.id)&&!incoming.some(o=>o.from===p.id)
  const choice=room.players.find(p=>p.id===selection&&available(p))
  const controls=useVisibleAction<HTMLDivElement>(!!choice)
  const hasChoice=room.players.some(available)
  const choose=(id:string)=>{
    stay(false)
    select(selection===id?undefined:id)
  }
  const title=host||watching?'The final seating plan':goal?.met?'You got your wish!':'Goal missed this round'
  return <section className="dinner">
    {reveal?<h1>{title}</h1>:watching?<header>
      <h1>Watching this round</h1>
      <p>Seats were assigned while you were away. {room.round<room.total?'Stay connected for the next round.':'Watch the final swaps.'}</p>
    </header>:host?<header>
      <h1>Who wants to swap?</h1>
      <p>Make a deal out loud. Accept one swap or keep your seat to lock it in.</p>
    </header>:goal&&<Secret room={room} goal={goal} hidden={hidden} hide={hide}/>}
    {playing&&<Requests {...props} hidden={hidden}/>}
    <Seats room={room} busy={busy} selected={choice?.id} available={available} choose={choose}/>
    {reveal?<Outcome room={room}/>:host||watching?null:locked?
      <div className="dinner-done" role="status">
        <strong><LockKeyhole/>Your seat is locked</strong>
        <p>{coaching(room,hidden)}</p>
      </div>:
      <div ref={controls} className="dinner-controls">
        {outgoing?<div className="dinner-pending">
          <span role="status">Waiting for {name(room,outgoing.to)}
            <SwapPreview room={room} id={outgoing.to} hidden={hidden} short/>
          </span>
          <button className="secondary" disabled={busy}
            onClick={()=>action({type:'table',round,op:'cancel',id:outgoing.id})}>Cancel offer</button>
        </div>:staying?<>
          <p role="status">Keep this seat for the rest of the round?</p>
          <div>
            <button className="secondary" disabled={busy} onClick={()=>stay(false)}>Go back</button>
            <button className="primary" disabled={busy}
              onClick={()=>action({type:'table',round,op:'stay'})}><LockKeyhole/>Keep seat</button>
          </div>
        </>:<>
          <p role="status">{choice?<>{choice.name} can accept to lock both seats.
            <SwapPreview room={room} id={choice.id} hidden={hidden}/>
          </>:
            hasChoice?'Tap a guest to offer a swap, or keep your seat.':
            incoming.length?'Reply to a request or keep your seat.':'No one is available to swap.'}</p>
          <div>
            <button className="secondary" disabled={busy} onClick={()=>{select(undefined);stay(true)}}>Stay here</button>
            {(choice||hasChoice)&&<button className="primary" disabled={busy||!choice} aria-label={choice&&'Offer swap to '+choice.name}
              onClick={()=>{if(choice)action({type:'table',round,op:'offer',to:choice.id},ack=>{if(ack.ok)select(undefined)})}}>
              <ArrowLeftRight/>Offer swap
            </button>}
          </div>
        </>}
      </div>}
  </section>
}
