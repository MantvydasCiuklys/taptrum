import {useState} from 'react'
import {ArrowLeft,ArrowRight,Bookmark,Check,ChevronDown,Clock3,Heart,RefreshCw,Shuffle,Trash2,X} from 'lucide-react'
import {GameArt} from './GameArt'
import {games} from './games'
import {suggestion} from './discovery'
import type {Props} from './players'
import type {Game,Room} from './protocol'
import {MAX,alternatives,budgets,connected,lengthOf,loadLists,minutes,mixQueue,saveLists,durationText,styles,type MixStyle} from './lineups'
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
        <GameArt id={id}/>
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
  const [lists,remember]=useState(loadLists)
  const [title,rename]=useState('')
  const [note,message]=useState('')
  const [remove,deleting]=useState<number>()
  const [selected,open]=useState<number>()
  const [plan,set]=useState<Game[]>(()=>kind==='mix'?mixQueue(room,budget):[])
  const mixing=kind==='mix'
  const list=selected!==undefined?lists[selected]:null
  const count=connected(room)
  const total=lengthOf(plan,count)
  const conflictPlan=plan.some(id=>conflict(room,id))
  const current=mixing?room.queue:[]
  const warning=current.length+plan.length>MAX
  const same=lists.some(list=>list.games.join()===room.queue.join())
  function change(ids:Game[]){set(ids);message('')}
  function generate(n:number,next=style){
    value(n)
    setStyle(next)
    change(mixQueue(room,n,n===budget&&style===next?plan:[],next))
  }
  function save(updated:typeof lists,note:string){
    if(!saveLists(updated))return message('Couldn’t save on this device. Check browser storage.')
    remember(updated)
    message(note)
    deleting(undefined)
    rename('')
  }
  function close(){if(list){open(undefined);change([])}else back()}
  const suggested=room.queue.length?games[room.queue[0]].title+(room.queue.length>1?' + '+(room.queue.length-1):''):''
  const actionText=mixing?'Add to queue':room.queue.length?'Replace queue':'Use lineup'
  return <div className="lineups">
    <button className="text-button return-queue" onClick={close}><ArrowLeft/>{list?'Saved lineups':'Queue'}</button>
    <h2 id="modal-title">{list?list.title:titleFor(kind)}</h2>
    {mixing&&<>
      <p>Choose your time and style. We’ll use group size, suggestions and tonight’s skips.</p>
      <div role="group" aria-label="Time to add" className="mix-time">{budgets.map(n=>
        <button key={n} aria-pressed={n===budget} onClick={()=>generate(n)}>{n} min</button>)}</div>
      <label className="mix-choose">
        Play style
        <span>{style.name}<ChevronDown/>
          <select aria-label="Play style" value={styles.indexOf(style)} onChange={e=>generate(budget,styles[Number(e.target.value)])}>
            {styles.map((item,i)=><option key={item.name} value={i}>{item.name}</option>)}
          </select>
        </span>
      </label>
      {style!==styles[0]&&<p className="style-hint">{style.hint}</p>}
    </>}
    {mixing||list?<div className="current-mix">
      <div className="mix-total" aria-live="polite">
        <span><Clock3/>{plan.length?durationText(total,'About '):'No games selected'}</span>
        {mixing&&<button className="text-button" onClick={()=>generate(budget)}><Shuffle/>Shuffle</button>}
      </div>
      <Draft ids={plan} change={change} room={room} budget={mixing?budget:undefined} style={style}/>
      <p className="mix-hint">{warning?'Your queue changed. Remove a game to fit six.':
        !plan.length?mixing?'Try more time or another style. You can also shuffle again.':'Use the back button to pick another lineup.':
        conflictPlan?'Swap the highlighted games to respect group size and skips.':
        mixing&&total>budget?'The player count changed. Shuffle again to fit your time.':
        list?'Swap any game to try something new. Your saved lineup stays the same.':
        'Swap individual games or add the mix after your current queue. Times are estimates.'}</p>
      <div className="night-close">
        <button className="primary" disabled={busy||!plan.length||conflictPlan||warning}
          onClick={()=>action({type:'queue',games:[...current,...plan]},back)}>{actionText}<ArrowRight/></button>
      </div>
    </div>:<>
      {room.queue.length>0&&!same?<form className="save-mix" onSubmit={e=>{
        e.preventDefault()
        save([{title:title.trim()||suggested,games:room.queue},...lists],'Lineup saved on this device.')
      }}>
        <label htmlFor="mix-name">Save your queue</label>
        <div><input id="mix-name" value={title} onChange={e=>rename(e.target.value)} placeholder={suggested} maxLength={32}/>
          <button className="primary"><Bookmark/>Save</button></div>
      </form>:same&&!note?<p className="queue-saved"><Check/>This queue is saved on this device.</p>:null}
      {note&&<p className="mix-hint" role="status">{note}</p>}
      <h3>On this device</h3>
      {!lists.length&&<p>{room.queue.length?'Save the queue to play it again another night.':'Add games to the queue, then come back to save them.'}</p>}
      <div className="saved-lineups">{lists.map((list,i)=>
        <div key={i}>
          <button className="open-lineup" disabled={busy} onClick={()=>{open(i);change(list.games);deleting(undefined)}}>
            <GameArt id={list.games[0]}/><div><b>{list.title}</b>
              <span>{list.games.length} {list.games.length===1?'game':'games'} · {durationText(lengthOf(list.games,count),'About ')}</span></div>
            <ArrowRight/>
          </button>
          {remove===i?<button className="text-button confirm-delete" onClick={()=>save(lists.filter((_,j)=>i!==j),'Removed from this device.')}>Delete</button>:
            <button className="icon" aria-label={'Delete '+list.title} onClick={()=>deleting(i)}><Trash2/></button>}
        </div>
      )}</div>
      <div className="night-close"><button className="secondary" onClick={back}>Back to queue</button></div>
    </>}
  </div>
}
