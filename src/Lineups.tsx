import {ModalTitle} from './Dialog'
import {useLayoutEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,Bookmark,Check,Clock3,Heart,RefreshCw,Shuffle,Trash2,X} from 'lucide-react'
import {GameArt} from './GameArt'
import {Picker} from './Picker'
import {ShareLineup,useSavedLineups} from './LineupSharing'
import {describePreset,familyCompatible} from './lineupLink'
import {games} from './games'
import {suggestion} from './discovery'
import type {Props} from './players'
import type {Game,Room} from './protocol'
import {MAX,alternatives,budgets,connected,lengthOf,changeList,minutes,mixQueue,orderDetail,sameList,suggestedTitle,unavailableLists,durationText,styles,type MixStyle,type Lineup,type ListChange} from './lineups'
import './lineups.css'

type Kind='mix'|'lists'
type Screen=Props&{back:()=>void;kind:Kind}
const titleFor=(kind:Kind)=>kind==='mix'?'Quick mix':'Saved lineups'
function conflict(room:Room,id:Game){
  if(room.excluded?.includes(id))return 'Skipped tonight'
  const n=connected(room)
  if(n&&n<games[id].min)return 'Needs '+games[id].min+' players'
  return ''
}

function Draft({room,ids,change,budget,style}:Pick<Props,'room'>&{ids:Game[];budget?:number;style:MixStyle;change:(games:Game[])=>void}){
  const n=connected(room)
  const options=alternatives(room,ids).filter(style.allows)
  return <div className="queue-list mix-list">
    {ids.map((id,i)=>{
      const title=games[id].title
      const votes=room.suggestions.find(s=>s.game===id)?.votes
      const conflictText=conflict(room,id)
      const swaps=budget?options.filter(next=>minutes(next,n)+lengthOf(ids,n)-minutes(id,n)<=budget):options
      return <div key={i}>
        <GameArt id={id} size="thumb"/>
        <div><b>{title}</b><span className={conflictText?'mix-warning':''}>
          {conflictText||games[id].tags[0]+' · '+durationText(minutes(id,n))}
        </span></div>
        {votes&&<span className="suggestions"><Heart/>{votes}</span>}
        <button className="icon" aria-label={'Swap '+title} title={swaps.length?'Swap for another game':'No other games fit'} disabled={!swaps.length}
          onClick={()=>change(ids.map((item,index)=>i===index?suggestion(swaps):item))}><RefreshCw/></button>
        <button className="icon" aria-label={'Remove '+title} onClick={()=>change(ids.filter((_,ix)=>ix!==i))}><X/></button>
      </div>
    })}
  </div>
}

export default function Lineups({room,busy,action,kind,back}:Screen){
  const [budget,value]=useState(20)
  const [style,setStyle]=useState(styles[0])
  const choices=room.family?styles.filter(item=>!item.topics):styles
  const collection=useSavedLineups(kind==='lists')
  const eligible=(item:Lineup)=>!room.family||familyCompatible({ids:item.games,preset:item.preset??{},family:true})
  const lists=collection.filter(eligible)
  const [title,rename]=useState('')
  const [note,message]=useState('')
  const [remove,deleting]=useState<Lineup>()
  const [undo,allowUndo]=useState<ListChange>()
  const [selected,open]=useState<{index:number;item:Lineup}>()
  const [orderOnly,accept]=useState(false)
  const body=useRef<HTMLDivElement>(null)
  const backButton=useRef<HTMLButtonElement>(null)
  const previous=useRef<typeof selected>(undefined)
  useLayoutEffect(()=>{
    // The preview replaces the list inside the same dialog. Start at its
    // title and put keyboard focus back on the saved item on return.
    if(selected!==undefined){
      body.current?.scrollTo(0,0)
      backButton.current?.focus({preventScroll:true})
    }else if(previous.current!==undefined){
      const prior=previous.current
      const found=lists.findIndex(item=>sameList(item,prior.item))
      body.current?.querySelectorAll<HTMLButtonElement>('.open-lineup')[found<0?Math.min(prior.index,lists.length-1):found]?.focus()
    }
    previous.current=selected
  },[selected])
  const [plan,set]=useState<Game[]>(()=>kind==='mix'?mixQueue(room,budget):[])
  const mixing=kind==='mix'
  const list=selected?.item
  const count=connected(room)
  const total=lengthOf(plan,count)
  const conflictPlan=plan.some(id=>conflict(room,id))
  const current=mixing?room.queue:[]
  const warning=current.length+plan.length>MAX
  const same=lists.some(list=>list.games.join()===room.queue.join()&&!list.preset&&!!list.family===!!room.family)
  const needsFamily=!!list?.family&&!room.family
  const acknowledge=!!list?.preset&&!orderOnly
  function change(ids:Game[]){set(ids);message('')}
  function generate(n:number,next=style){
    value(n)
    setStyle(next)
    change(mixQueue(room,n,n===budget&&style===next?plan:[],next))
  }
  function save(edit:ListChange,note:string,clearName=false){
    const result=changeList(edit)
    if('error'in result)return message(result.error)
    allowUndo(edit.after?undefined:result.undo)
    message(note)
    deleting(undefined)
    if(clearName)rename('')
  }
  function close(){if(list){open(undefined);change([])}else back()}
  const suggested=room.queue.length?suggestedTitle(room.queue):''
  const actionText=mixing?'Add to queue':room.queue.length?'Replace queue':'Use lineup'
  const hint=needsFamily?'This lineup needs Family mode. Open it from Saved on the home page to start a new Family room.':
    warning?'A queue holds six games. Remove a game here or start the full lineup from Saved on the home page.':
    !plan.length?mixing?'Try more time or another play style.':'Go back to choose another lineup.':
    conflictPlan?'Swap or remove the highlighted games to fit your group.':
    mixing&&total>budget?'The group size changed. Shuffle again to fit your time.':
    mixing&&room.queue.length+plan.length>=6&&total<=budget-8?'A queue holds up to six games.':
    list?'Changes here won’t affect your saved lineup.':''
  return <div className="lineups">
    <div className="lineup-heading">
      {list&&<button ref={backButton} className="icon return-queue" aria-label="Back to saved lineups" onClick={close}><ArrowLeft/></button>}
      <ModalTitle>{list?list.title:titleFor(kind)}</ModalTitle>
    </div>
    <div className="lineup-body" ref={body}>
    {mixing&&<div className="mix-controls">
      <p aria-live="polite">{style===styles[0]?'Quick mix uses your group size, suggestions and skips.':style.hint}</p>
      <div role="group" aria-label="Time to add" className="mix-time">{budgets.map(n=>
        <button key={n} aria-pressed={n===budget} onClick={()=>generate(n)}>{n} min</button>)}</div>
      <label className="mix-choose">
        Play style
        <Picker label="Play style" className="mix-style" value={choices.indexOf(style)}
          options={choices.map((item,i)=>({value:i,label:item.name}))}
          onChange={i=>generate(budget,choices[i])}/>
      </label>
    </div>}
    {mixing||list?<div className="current-mix">
      <div className="mix-total" aria-live="polite">
        <span><Clock3/>{plan.length?durationText(total,'About '):'No games selected'}</span>
        {mixing&&<button className="text-button" onClick={()=>generate(budget)}><Shuffle/>Shuffle</button>}
      </div>
      {hint&&<p className="mix-hint" role="status">{hint}</p>}
      {list&&!lists.some(item=>sameList(list,item))&&<p className="mix-hint" role="status">The saved lineup changed in another tab. This preview keeps your earlier order.</p>}
      {list?.preset&&!needsFamily&&<label className="shared-check queue-settings">
        <input type="checkbox" checked={orderOnly} onChange={e=>accept(e.target.checked)}/>
        <span>Queue the games without saved settings<small>{describePreset(list.preset)} applies only when starting a new room from Saved.</small></span>
      </label>}
      <Draft ids={plan} change={change} room={room} budget={mixing?budget:undefined} style={style}/>
    </div>:<>
      <div className="lineup-save">
      {room.queue.length>0&&!same?<form className="save-mix" onSubmit={e=>{
        e.preventDefault()
        save({after:{title:title.trim()||suggested,games:room.queue,...(room.family?{family:true}:{})}},'Lineup saved on this device.',true)
      }}>
        <label htmlFor="mix-name">Save your queue</label>
        <div><input id="mix-name" value={title} onChange={e=>rename(e.target.value)} placeholder={suggested} maxLength={32}/>
          <button className="primary"><Bookmark/>Save</button></div>
      </form>:same&&!note?<p className="queue-saved"><Check/>This queue is saved on this device.</p>:null}
      {note&&<p className="mix-hint" role="status">{note} {undo&&<button className="text-button undo-list"
        onClick={()=>save(undo,'Lineup restored.')}>Undo</button>}</p>}
      </div>
      <div className="lineup-library">
      <h3>On this device</h3>
      {!!unavailableLists()&&<p>Some saved lineups use unavailable games or settings. They’re still on this device.</p>}
      {!lists.length&&<p>{room.queue.length?'Save this queue to play it again.':'Add games to the queue, then come back to save them.'}</p>}
      <div className="saved-lineups">{lists.map((list,i)=>{
        const detail=orderDetail(lists,list)
        return <div key={i}>
          <button className="open-lineup" disabled={busy} onClick={()=>{open({index:i,item:list});accept(false);change(list.games);deleting(undefined);allowUndo(undefined)}}>
            <GameArt id={list.games[0]} size="thumb"/><div><b>{list.title}</b>
              <span>{list.games.length} {list.games.length===1?'game':'games'} · {durationText(lengthOf(list.games,count),'About ')}{list.family?' · Family':''}</span>
              {detail&&<span>{detail}</span>}
              {list.preset&&<span>{describePreset(list.preset)}</span>}</div>
            <ArrowRight/>
          </button>
          {remove&&sameList(remove,list)?<button className="text-button confirm-delete" onClick={()=>save({before:list},'Removed from this device.')}>Delete</button>:
            <button className="icon" aria-label={'Delete '+list.title} aria-description={detail} onClick={()=>deleting(list)}><Trash2/></button>}
        </div>
      })}</div>
      </div>
    </>}
    </div>
    <div className="night-close">
      {(mixing||list)&&!needsFamily&&!acknowledge&&<ShareLineup room={room} ids={plan}/>}
      {mixing||list?<button className="primary" disabled={busy||!plan.length||conflictPlan||warning||needsFamily||acknowledge}
        onClick={()=>action({type:'queue',games:[...current,...plan],topics:mixing?style.topics:undefined},back)}>{actionText}<ArrowRight/></button>:
        <button className="secondary" onClick={back}>Back to queue</button>}
    </div>
  </div>
}
