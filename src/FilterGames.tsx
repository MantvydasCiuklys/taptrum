import {useState} from 'react'
import {Check,ChevronDown,EyeOff,Users,X} from 'lucide-react'
import {Modal} from './Dialog'
import {blank,fits,needs,type Options,type Need} from './filters'
import type {Game} from './protocol'
import './filter-games.css'

export function PlayerCount({size,change}:{size:number;change:(n:number)=>void}){
  return <label className="size-filter">
    <Users/><span>{size?size+(size===1?' player':' players'):'Players'}</span><ChevronDown/>
    <select value={size} onChange={e=>change(Number(e.target.value))} aria-label="Number of players">
      <option value="0">Any group size</option>
      {Array.from({length:12},(_,i)=><option value={i+1} key={i}>{i+1} {i?'players':'player'}</option>)}
    </select>
  </label>
}

export function ActiveFilters({value,change,count}:{value:Options;change:(v:Options)=>void;count:number}){
  if(!value.needs.length&&!value.maxMinutes)return null
  return <div className="active-filters">
    <span role="status">{count} {count===1?'game':'games'}</span>
    {value.maxMinutes>0&&<button onClick={()=>change({...value,maxMinutes:0})}>Up to {value.maxMinutes} min<X/></button>}
    {needs.filter(rule=>value.needs.includes(rule.key)).map(rule=>
      <button key={rule.key} onClick={()=>change({...value,needs:value.needs.filter(k=>k!==rule.key)})}>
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
  const constrained=category!=='All games'||!!search.trim()
  function toggle(key:Need){
    const active=draft.needs
    update({...draft,needs:active.includes(key)?active.filter(k=>k!==key):[...active,key]})
  }
  return <Modal className="filter-games" close={close}>
    <h2 id="modal-title">Filter games</h2>
    <div className="group-row">Group size<PlayerCount size={draft.size} change={size=>update({...draft,size})}/></div>
    <fieldset>
      <legend>Game length</legend>
      <div className="game-time">
        {lengths.map(t=><button key={t} onClick={()=>update({...draft,maxMinutes:t})}
          aria-label={t?'Up to '+t+' minutes':'Any length'} aria-pressed={draft.maxMinutes===t}>{t?t+' min':'Any'}</button>)}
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
      {constrained&&<p>Searching {category==='All games'?'all games':category}{search.trim()?' for “'+search.trim()+'”':''}</p>}
      {!count&&<p role="status">{constrained?'Try fewer filters or clear your search and category.':'Remove a filter to find a match.'}</p>}
      <div>
        <button className="secondary" onClick={()=>update(blank)}>Reset</button>
        <button className="primary" disabled={!count} onClick={()=>apply(draft)}>
          {count?'Show '+count+(count===1?' game':' games'):'No matches'}
        </button>
      </div>
    </div>
  </Modal>
}
