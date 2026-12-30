import {useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {ChevronRight,Upload} from 'lucide-react'
import {customGames} from '../shared/custom.mjs'
import {PackEditor} from './CustomCards'
import {importPack,readDraft,readLibrary,type SavedPack} from './customData'
import {Modal,ModalTitle} from './Dialog'
import {GameArt} from './GameArt'
import {gameIds,games} from './games'
import type {Game,LaunchOptions} from './protocol'

type Props={
  initial:Game|'choose'
  busy:boolean
  close:()=>void
  launch:(id:Game,options:LaunchOptions)=>void
}

// Deliberately omit names and examples from the picker. The host may
// already be projecting the library onto the TV.
export default function MyPacks({initial,busy,close,launch}:Props){
  const [game,select]=useState<Game|undefined>(initial==='choose'?undefined:initial)
  const [incoming,preview]=useState<SavedPack>()
  const [error,warn]=useState('')
  const [loading,wait]=useState(false)
  const file=useRef<HTMLInputElement>(null)
  async function load(source:File){
    wait(true);warn('')
    try{
      const pack=await importPack(undefined,source)
      preview(pack)
      select(pack.game)
    }catch(error){warn((error as Error).message)}
    finally{wait(false)}
  }
  if(game)return <PackEditor key={game} game={game} busy={busy} startSaved={initial==='choose'} incoming={incoming}
    host={(custom,playHere)=>launch(game,{custom,playHere})}
    close={initial==='choose'?()=>{preview(undefined);select(undefined);warn('')}:close}/>
  const items=gameIds.filter(id=>customGames.includes(id)).map(id=>({id,n:readLibrary(id).length,draft:readDraft(id)}))
    .sort((a,b)=>Number(!!b.draft)-Number(!!a.draft)||b.n-a.n)
  return createPortal(<Modal pinned className="pack-picker" close={close}>
    <ModalTitle>My packs</ModalTitle>
    <p>Choose a game to make or edit cards. Saved packs are private to this browser profile.</p>
    <input type="file" hidden ref={file} accept=".json,application/json" onChange={e=>{
      const selected=e.target.files?.[0]
      e.target.value=''
      if(selected)void load(selected)
    }}/>
    <button className="text-button import-any" disabled={loading} onClick={()=>file.current?.click()}>
      <Upload/>{loading?'Checking file…':'Import a pack'}
    </button>
    {error&&<p role="alert">{error}</p>}
    <div className="pack-games">{items.map(({id,n,draft})=>
      <button key={id} aria-haspopup="dialog" disabled={loading} onClick={()=>select(id)}>
        <GameArt id={id} size="thumb"/>
        <span><b>{games[id].title}</b><small>{draft?'Continue draft':n?n+' saved':'Create pack'}</small></span>
        <ChevronRight/>
      </button>)}</div>
  </Modal>,document.body)
}
