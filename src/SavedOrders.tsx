import {lazy,Suspense,useLayoutEffect,useRef,useState} from 'react'
import {ChevronRight,Pencil,Plus,X} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {GameArt} from './GameArt'
import {games} from './games'
import {PlanPreview,type StartPlan} from './LineupSharing'
import {changeList,orderDetail,unavailableLists,type Lineup,type ListChange} from './lineups'
import {describePreset} from './lineupLink'
import type {Game} from './protocol'
import type {Options} from './filters'

const LineupEditor=lazy(()=>import('./LineupEditor'))
type Notice={text:string;undo?:ListChange;error?:boolean}
type Props=StartPlan&{
  lists:Lineup[];filters:Options;choices:Game[];searching:boolean;filtered:boolean;reset:()=>void
}
export default function SavedOrders({family,busy,launch,lists,filters,choices,searching,filtered,reset}:Props){
  const [chosen,select]=useState<Lineup>()
  const [editing,edit]=useState<Lineup|'new'>()
  const [notice,message]=useState<Notice>()
  const feedback=useRef<HTMLDivElement>(null)
  const skipped=unavailableLists()
  function change(intent:ListChange){
    const result=changeList(intent)
    if('error'in result)return result.error
    edit(undefined)
    message({text:!intent.after?'Lineup removed.':intent.before?'Changes saved.':'Lineup saved.',undo:result.undo})
  }
  function undo(intent:ListChange){
    const result=changeList(intent)
    message('error'in result?{text:result.error,error:true}:{text:'Change undone.'})
  }
  useLayoutEffect(()=>{
    if(!notice)return
    feedback.current?.focus({preventScroll:true})
    feedback.current?.scrollIntoView({block:innerHeight<440?'center':'nearest'})
  },[notice])
  if(!lists.length&&(searching||!choices.length&&!skipped&&!filtered)&&!notice&&!editing&&!chosen)return null
  return <section className="saved-orders" aria-label="Saved lineups">
    <header>
      <h2>Saved lineups</h2>
      {!searching&&!!choices.length&&<button className="text-button" aria-haspopup="dialog" onClick={()=>edit('new')}>
        <Plus/>New lineup
      </button>}
    </header>
    {notice&&<div className="order-notice" ref={feedback} tabIndex={-1}>
      <span role={notice.error?'alert':'status'}>{notice.text}</span>
      {notice.undo&&<button className="text-button" onClick={()=>undo(notice.undo!)}>Undo</button>}
      <button className="icon" aria-label="Dismiss lineup message" onClick={()=>message(undefined)}><X/></button>
    </div>}
    {!!skipped&&<p role="status">Some saved lineups use unavailable games or settings. They’re still on this device.</p>}
    {!lists.length&&!searching&&(filtered?<p>These filters hide saved lineups. <button className="text-button" onClick={reset}>Show all</button></p>:
      !!choices.length&&<p>Pick up to seven games to host in order.</p>)}
    {!!lists.length&&<div className="order-cards">{lists.map((item,i)=>{
      const detail=orderDetail(lists,item)
      return <div key={i}>
        <button className="open-order" aria-haspopup="dialog" onClick={()=>select(item)}>
          <GameArt id={item.games[0]} size="thumb"/>
          <span><strong>{item.title}</strong><small>{item.games.length} {item.games.length===1?'game':'games'} · {Math.max(...item.games.map(id=>games[id].min))}–12 players{item.family?' · Family':''}</small>
            {detail&&<small>{detail}</small>}
            {item.preset&&<small>{describePreset(item.preset)}</small>}</span>
          <ChevronRight/>
        </button>
        <button className="icon edit-order" aria-label={'Edit '+item.title} aria-description={detail} title="Edit lineup" aria-haspopup="dialog"
          onClick={()=>edit(item)}><Pencil/></button>
      </div>
    })}</div>}
    {chosen&&<PlanPreview initial={chosen.games} title={chosen.title} players={filters.size} family={family||!!chosen.family}
      busy={busy} preset={chosen.preset} launch={launch} close={()=>select(undefined)} fromSaved/>}
    {editing&&<Suspense fallback={<Modal close={()=>edit(undefined)}><ModalTitle>Opening lineup…</ModalTitle></Modal>}>
      <LineupEditor before={editing==='new'?undefined:editing} choices={choices} family={family} filters={filters}
        save={change} close={()=>edit(undefined)}/>
    </Suspense>}
  </section>
}
