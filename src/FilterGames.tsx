import {useState} from 'react'
import {Check,EyeOff,Users,X} from 'lucide-react'
import {Picker} from './Picker'
import {Modal,ModalTitle} from './Dialog'
import {blank,fits,needs,recoverFilter,type Options,type Need} from './filters'
import './filter-games.css'
import type {Game} from './protocol'

const groupSizes=Array.from({length:13},(_,n)=>({
  value:n,label:n===0?'Any group size':n+(n===1?' player':' players'),
}))

export function PlayerCount({size,change,empty='Players'}:{size:number;change:(n:number)=>void;empty?:string}){
  return <Picker label="Number of players" numbers className="size-filter" icon={<Users/>}
    value={size} caption={size?undefined:empty} options={groupSizes} onChange={change}/>
}

export function ActiveFilters({value,change,count}:{value:Options;change:(v:Options)=>void;count:number}){
  if(!value.needs.length&&!value.maxMinutes)return null
  return <div className="active-filters">
    <span role="status">{count} {count===1?'game':'games'}</span>
    {value.maxMinutes>0&&<button title="Remove time limit" onClick={()=>change({...value,maxMinutes:0})}>Up to {value.maxMinutes} min<X/></button>}
    {needs.filter(rule=>value.needs.includes(rule.key)).map(rule=>
      <button key={rule.key} title={'Remove '+rule.name} onClick={()=>change({...value,needs:value.needs.filter(k=>k!==rule.key)})}>
        {rule.name}<X/>
      </button>)}
    {value.needs.length+Number(!!value.maxMinutes)>1&&
      <button className="reset-needs" onClick={()=>change({...blank,size:value.size})}>Clear filters</button>}
  </div>
}

type Props={
  value:Options
  choices:Game[]
  apply:(options:Options)=>void
  close:()=>void
  hidden:number
  seeHidden:()=>void
  category:string
  search:string
}
export default function FilterGames({value,choices,apply,close,hidden,seeHidden,category,search}:Props){
  const [draft,update]=useState(value)
  const lengths=[...new Set([0,5,10,15,value.maxMinutes])].sort((a,b)=>a-b)
  const count=choices.filter(id=>fits(id,draft)).length
  const recovery=count?undefined:recoverFilter(choices,draft)
  const constrained=category!=='All games'||!!search.trim()
  function toggle(key:Need){
    const active=draft.needs
    update({...draft,needs:active.includes(key)?active.filter(k=>k!==key):[...active,key]})
  }
  return <Modal pinned className="filter-games" close={close}>
    <ModalTitle>Filter games</ModalTitle>
    <div className="group-row">Group size<PlayerCount size={draft.size} change={size=>update({...draft,size})}/></div>
    <fieldset>
      <legend>Game length</legend>
      <div className="game-time">
        {lengths.map(t=><button key={t} onClick={()=>update({...draft,maxMinutes:t})}
          aria-label={t?'Up to '+t+' min':'Any length'} aria-pressed={draft.maxMinutes===t}>{t?t+' min':'Any'}</button>)}
      </div>
      <p>Approximate maximum with standard settings.</p>
    </fieldset>
    <fieldset>
      <legend>How you want to play</legend>
      <div className="need-list">{needs.map(({key,name,hint})=>{
        const on=draft.needs.includes(key)
        return <button key={key} onClick={()=>toggle(key)} aria-pressed={on}>
          <span>{name}<small>{hint}</small></span><i>{on&&<Check/>}</i>
        </button>
      })}</div>
    </fieldset>
    {hidden>0&&<button className="view-excluded" onClick={seeHidden}><EyeOff/>View hidden games ({hidden})</button>}
    <div className="apply-filters">
      {constrained&&<p className="filter-scope">Searching {category==='All games'?'all games':category}{search.trim()?' for “'+search.trim()+'”':''}</p>}
      {!count&&<p role="status">{recovery?<button className="filter-recovery" onClick={()=>update(recovery.value)}>{recovery.label}</button>:
        !choices.length?'Close filters and try a different search or category.':'Try a different group size or category.'}</p>}
      <div>
        <button className="secondary" onClick={()=>update(blank)}>Reset</button>
        <button className="primary" disabled={!count} onClick={()=>apply(draft)}>
          {count?'Show '+count+(count===1?' game':' games'):'No matches'}
        </button>
      </div>
    </div>
  </Modal>
}
