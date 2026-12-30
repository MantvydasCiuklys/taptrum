import {useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Bookmark,Check,Plus,RotateCcw,Search,Trash2,X} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {CatalogArt} from './GameArt'
import {GameOrder} from './LineupSharing'
import {games} from './games'
import {personalList} from './catalog'
import {discoveryResults,parseDiscovery} from './discovery'
import {fits,type Options} from './filters'
import {describePreset} from './lineupLink'
import {durationText,lengthOf,MAX,minutes,sameList,suggestedTitle,type Lineup,type ListChange} from './lineups'
import {isFamilyGame} from '../shared/family.mjs'
import type {Game} from './protocol'
import './lineup-editor.css'

type OptionsForOrder={family:boolean;choices:Game[];filters:Options;close:()=>void}
type ChoiceProps=OptionsForOrder&{ids:Game[];add:(games:Game[])=>void}
function ChooseGames({choices,ids,filters,family,close,add}:ChoiceProps){
  const [favorites]=useState(()=>personalList('saved'))
  const [query,search]=useState('')
  const [picks,change]=useState<Game[]>([])
  const [leaving,ask]=useState(false)
  const results=useRef<HTMLDivElement>(null)
  const field=useRef<HTMLInputElement>(null)
  const sorted=choices.slice().sort((a,b)=>Number(favorites.includes(b))-Number(favorites.includes(a))||
    games[a].title.localeCompare(games[b].title))
  const parsed=parseDiscovery(query)
  const visible=parsed.size>12?[]:query.trim()?discoveryResults(parsed.text,family).ids.filter(id=>choices.includes(id)&&fits(id,parsed)):sorted
  const total=ids.length+picks.length
  const full=total===MAX+1
  const picking=!!picks.length
  const name=ids.length?'Add games':'New lineup'
  function filter(text:string){
    search(text)
    results.current?.scrollTo(0,0)
  }
  return createPortal(<Modal pinned dirty={picking} close={()=>picking?ask(true):close()} className="shared-lineup pick-lineup">
    <ModalTitle>{name}</ModalTitle>
    <div className="order-search">
      <Search/>
      <input ref={field} type="search" value={query} onChange={e=>filter(e.currentTarget.value)}
        aria-label="Search lineup games" autoComplete="off" autoCorrect="off" spellCheck={false}
        enterKeyHint="search" placeholder="Find a game" maxLength={100} onKeyDown={e=>{
          if(e.nativeEvent.isComposing)return
          if(e.key==='Escape'&&query){e.preventDefault();filter('')}
          if(e.key==='ArrowDown'||e.key==='Enter'){
            e.preventDefault()
            results.current?.querySelector<HTMLButtonElement>('button:enabled')?.focus()
          }
        }}/>
      {query&&<button className="icon" aria-label="Clear game search" onClick={()=>{filter('');field.current?.focus()}}><X/></button>}
    </div>
    <div className="order-progress" role="status">
      <span>{full?'Lineup full':filters.size?filters.size+(filters.size===1?' player':' players'):family?'Family games':'Choose in play order'}</span>
      <span>{total} of {MAX+1} games</span>
    </div>
    <div className="order-candidates" ref={results}>
      {visible.map(id=>{
        const index=picks.indexOf(id)
        const picked=index!==-1
        return <button key={id} aria-pressed={picked} disabled={full&&!picked}
          onClick={()=>change(picked?picks.filter(game=>game!==id):[...picks,id])}>
          <CatalogArt id={id} size="thumb" priority={false} paused={false}/>
          <span><strong>{games[id].title}</strong><small>
            {ids.includes(id)?'Play again':games[id].min+'–12 players'} · {durationText(minutes(id,filters.size))}
          </small></span>
          {picked?<b>{ids.length+index+1}</b>:<Plus/>}
        </button>
      })}
      {!visible.length&&<p role="status">No games match. Try another title or clear the library filters.</p>}
    </div>
    <div className="shared-actions">
      <button className="primary" disabled={!picking} onClick={()=>add([...ids,...picks])}>
        <Check/>{ids.length?picking?'Add '+picks.length+(picks.length===1?' game':' games'):'Add games':'Review lineup'}
      </button>
    </div>
    {leaving&&createPortal(<Modal close={()=>ask(false)} className="shared-lineup order-confirm">
      <ModalTitle>Discard picks?</ModalTitle>
      <p>{picks.length===1?'This game hasn’t':'These '+picks.length+' games haven’t'} been added to the lineup yet.</p>
      <div className="shared-actions">
        <button className="secondary" onClick={()=>ask(false)}>Keep picking</button>
        <button className="primary" onClick={close}>Discard</button>
      </div>
    </Modal>,document.body)}
  </Modal>,document.body)
}

type Props=OptionsForOrder&{before?:Lineup;save:(change:ListChange)=>string|undefined}
export default function LineupEditor({before,choices,filters,family,save,close}:Props){
  const [title,rename]=useState(before?.title??'')
  const [ids,update]=useState<Game[]>(before?.games??[])
  const [adding,add]=useState(!before)
  const [original,begin]=useState(before?.games)
  const firstPick=!original
  const [confirm,ask]=useState<'delete'|'discard'|'settings'>()
  const [error,message]=useState('')
  const mode=before?!!before.family:family
  const familyOnly=mode||family
  const valid=familyOnly?choices.filter(isFamilyGame):choices
  const previous=original??[]
  const fallback=ids.length?suggestedTitle(ids):'Friday night'
  const changed=ids.join()!==previous.join()
  const losesSettings=!!before?.preset&&ids[0]!==previous[0]
  const preset=losesSettings?undefined:before?.preset
  const after={title:title.trim()||fallback,games:ids,family:mode,preset}
  const dirty=before?!sameList(before,after):!!ids.length||!!title.trim()
  const disabled=!dirty||!ids.length
  function change(order:Game[]){
    update(order)
    if(firstPick)begin(order)
    add(false)
    message('')
  }
  function submit(remove=false){
    ask(undefined)
    message(save({before,after:remove?undefined:after})??'')
  }
  function commit(){
    if(disabled)return
    if(losesSettings)ask('settings')
    else submit()
  }
  const picker=adding&&<ChooseGames choices={valid} ids={ids} filters={filters} family={familyOnly}
    add={change} close={firstPick?close:()=>add(false)}/>
  if(firstPick)return picker
  return createPortal(<Modal pinned dirty={dirty} close={()=>dirty?ask('discard'):close()} className="shared-lineup plan-preview lineup-editor">
    <ModalTitle>{before?'Edit lineup':'New lineup'}</ModalTitle>
    <label className="order-title">
      <span>Lineup name <small>Private to this device</small></span>
      <input aria-label="Lineup name" autoComplete="off" value={title} placeholder={fallback} maxLength={32}
        onChange={e=>{rename(e.currentTarget.value);message('')}} onKeyDown={e=>{
          if(!e.nativeEvent.isComposing&&e.key==='Enter')commit()
        }}/>
    </label>
    <div className="edit-sequence">
      <GameOrder ids={ids} family={mode} update={change} canEmpty/>
      <div className="order-changes">
        {ids.length<MAX+1?<button className="text-button" onClick={()=>add(true)} aria-haspopup="dialog"><Plus/>Add games</button>:
          <small>Seven games max</small>}
        {changed?<button className="text-button" onClick={()=>change(previous)}><RotateCcw/>Reset order</button>:
          !!ids.length&&<small>{durationText(lengthOf(ids,filters.size,preset),'About ')}</small>}
      </div>
      {preset&&<p>First game · {describePreset(preset)}</p>}
      {losesSettings&&!!ids.length&&<p role="status">Only the original first game can use your saved settings.</p>}
    </div>
    <div className="order-commit">
      {error&&<p role="alert">{error}</p>}
      <div className="shared-actions">
        {before&&<button className="icon delete-order" aria-label="Delete lineup" aria-haspopup="dialog" title="Delete lineup"
          onClick={()=>ask('delete')}><Trash2/></button>}
        <button className="primary" disabled={disabled} onClick={commit}><Bookmark/>{before?'Save changes':'Save lineup'}</button>
      </div>
    </div>
    {picker}
    {confirm&&createPortal(<Modal close={()=>ask(undefined)} className="shared-lineup order-confirm">
      <ModalTitle>{confirm==='delete'?'Delete lineup?':confirm==='settings'?'Remove settings?':'Discard changes?'}</ModalTitle>
      <p>{confirm==='delete'?'This removes the lineup from this device. Shared links will still work.':
        confirm==='settings'?games[previous[0]].title+' is no longer first. This removes your settings for it.':'You have unsaved changes to this lineup.'}</p>
      {confirm==='settings'&&before?.preset&&<p className="order-settings">{describePreset(before.preset)}</p>}
      <div className="shared-actions">
        <button className="secondary" onClick={()=>ask(undefined)}>{confirm==='delete'?'Cancel':'Keep editing'}</button>
        <button className="primary" onClick={()=>confirm==='discard'?close():submit(confirm==='delete')}>
          {confirm==='settings'?'Remove & save':confirm==='delete'?'Delete':'Discard'}
        </button>
      </div>
    </Modal>,document.body)}
  </Modal>,document.body)
}
