import {useLayoutEffect,useRef,useState,type CSSProperties,type KeyboardEvent} from 'react'
import {Check,CheckCircle2,Image as Picture,Lightbulb,Puzzle,RotateCw,Sparkles,X,ZoomIn,ZoomOut} from 'lucide-react'
import {scenes} from '../../shared/mosaic.mjs'
import {atCapacity,Face,type Props} from '../players'
import {Modal,ModalTitle} from '../Dialog'
import type {Room} from '../protocol'
import {play} from '../sound'
import Poster,{loadArt,png,printFrame} from './Poster'
import './mosaic.css'

type Selection={slot:number;piece:number}
type Notice={placed:number}|{miss:number}

function sceneInfo(room:Room){
  const {scene,tiles,placed}=room.mosaic!
  const art=scenes.find(s=>s.id===scene)
  return {
    image:'/scenes/'+scene+(art?.vector?'.svg':'.webp'),
    title:room.prompt||art?.title||'Mosaic',
    fixed:tiles.filter((piece,i)=>piece===i).length,
    total:tiles.length,
    helpers:Object.values(placed).filter(count=>count>0).length,
  }
}

// Solved neighbors share the same uninterrupted image underneath the loose
// pieces. The reference control simply uncovers that image in place.
function crop(piece:number,columns:number,rows:number){
  return {backgroundPosition:(piece%columns)*100/(columns-1)+'% '+Math.floor(piece/columns)*100/(rows-1)+'%'}
}

function Reference({open,show}:{open:boolean;show:(value:boolean)=>void}){
  const start=useRef<number|undefined>(undefined)
  function cancel(){
    if(start.current!==undefined)show(false)
    start.current=undefined
  }
  return <button className="secondary mosaic-reference" type="button" aria-pressed={open}
    title="Hold for a quick look or tap to switch views"
    onPointerDown={e=>{
      if(e.button!==0||!e.isPrimary)return
      e.currentTarget.setPointerCapture(e.pointerId)
      start.current=open?-Infinity:performance.now()
      show(true)
    }}
    onPointerUp={e=>{
      if(!e.isPrimary||start.current===undefined)return
      show(performance.now()-start.current<300)
      start.current=undefined
    }}
    onPointerCancel={cancel} onLostPointerCapture={cancel} onBlur={cancel}
    onContextMenu={e=>e.preventDefault()}
    onClick={e=>{if(!e.detail)show(!open)}}>
    {open?<><Puzzle/>Back to puzzle</>:<><Picture/>See picture</>}
  </button>
}

function PuzzleBoard({room,action,busy}:Props){
  const {tiles,last}=room.mosaic!
  const {image,title,fixed,total}=sceneInfo(room)
  const columns=room.columns??Math.round(Math.sqrt(total*1.5))
  const rows=total/columns
  const host=room.me==='host'
  const [choice,select]=useState<Selection>()
  const [hint,guide]=useState<Selection>()
  const [notice,notify]=useState<Notice>()
  const [preview,show]=useState(false)
  const [zoomed,zoom]=useState(false)
  const [load,state]=useState<'loading'|'ready'|'failed'>('loading')
  const [retry,reload]=useState(0)
  const [cursor,point]=useState(0)
  const viewport=useRef<HTMLDivElement>(null)
  const keyboard=useRef(false)
  const source=choice&&tiles[choice.slot]===choice.piece?choice:undefined
  const row=source&&source===hint?Math.floor(source.piece/columns):undefined
  const moved=!!choice&&!source
  const tabStop=tiles[cursor]===cursor?tiles.findIndex((piece,i)=>piece!==i):cursor
  const url=retry?image+'?retry='+retry:image
  const art={
    '--art':`url("${url}")`,'--columns':columns,'--rows':rows,
    '--crop-size':columns*100+'% '+rows*100+'%',
  } as CSSProperties

  // Keep the selected area in view when magnifying. Subsequent selections
  // never change the scroll position while another guest rearranges tiles.
  useLayoutEffect(()=>{
    const view=viewport.current
    if(!view)return
    const x=source?(source.slot%columns+.5)/columns:.5
    const y=source?(Math.floor(source.slot/columns)+.5)/rows:.5
    view.scrollLeft=zoomed?x*view.scrollWidth-view.clientWidth/2:0
    view.scrollTop=zoomed?y*view.scrollHeight-view.clientHeight/2:0
  },[zoomed])

  // Keep the whole highlighted row visible after rotating the phone. Let
  // players pan along it without moving their selection or losing their spot.
  useLayoutEffect(()=>{
    const view=viewport.current
    if(!view||!zoomed||row===undefined)return
    const center=()=>{view.scrollTop=(row+.5)*view.scrollHeight/rows-view.clientHeight/2}
    center()
    if(typeof ResizeObserver==='undefined')return
    const observer=new ResizeObserver(center)
    observer.observe(view)
    return ()=>observer.disconnect()
  },[row,rows,zoomed])

  // When the focused piece snaps into place it becomes a disabled button.
  // Leave keyboard players on the next loose piece instead of losing focus.
  useLayoutEffect(()=>{
    if(!keyboard.current||preview||tabStop<0||cursor===tabStop)return
    const node=viewport.current
    if(!node||!(document.activeElement===document.body||node.contains(document.activeElement)))return
    node.querySelector<HTMLButtonElement>(`[data-slot="${tabStop}"]`)?.focus()
  },[cursor,tabStop,preview])

  function clear(){
    select(undefined)
    notify(undefined)
  }

  function tap(slot:number){
    const piece=tiles[slot]
    if(host||busy||preview||load!=='ready'||slot===piece)return
    notify(undefined)
    if(!source){select({slot,piece});return}
    if(source.slot===slot){clear();return}
    // Include the observed contents of both slots. A different player may
    // move either piece between the second tap and arrival at the server.
    action({type:'swap',round:room.round,slots:[source.slot,slot],pieces:[source.piece,piece]},ack=>{
      if(!ack.ok)return
      if(!ack.correct){notify({miss:slot});return}
      select(undefined)
      notify({placed:Number(source.piece===slot)+Number(piece===source.slot)})
      play('ready')
    })
  }

  function navigate(e:KeyboardEvent<HTMLButtonElement>,slot:number){
    const delta:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowDown:columns,ArrowUp:-columns}
    if(!Object.hasOwn(delta,e.key))return
    e.preventDefault()
    const step=delta[e.key]
    for(let i=slot+step;i>=0&&i<total;i+=step){
      if(tiles[i]===i)continue
      viewport.current?.querySelector<HTMLButtonElement>(`[data-slot="${i}"]`)?.focus()
      break
    }
  }

  const recent=room.players.find(p=>p.id===last?.id)
  const missed=notice&&'miss' in notice?notice.miss:undefined
  const placed=notice&&'placed' in notice?notice.placed:0
  const heading=preview?'Complete picture':moved&&busy?'Checking the fit…':moved?'A teammate moved that piece.':
    missed!==undefined?'Try a different spot.':source?'Where does this piece fit?':
    placed===2?'Two pieces in one move!':placed?'Piece placed!':'Tap a loose piece.'
  const detail=preview?'Return to keep playing.':row!==undefined?'Look in row '+(row+1)+' of '+rows+'.':
    source?'Tap a spot or show the row for a hint.':
    moved||placed?'Pick another loose piece.':'Then tap where it belongs. Checked pieces stay put.'
  return <section className="mosaic-stage" style={art}
    onKeyDown={e=>{if(e.key==='Escape'&&(preview||choice)){e.preventDefault();if(preview)show(false);else clear()}}}>
    <header>
      <h1>{title}</h1>
      <span><b>{fixed} / {total}</b> pieces placed</span>
    </header>
    <div className="mosaic-meter" role="progressbar" aria-label="Pieces placed" aria-valuemin={0} aria-valuemax={total} aria-valuenow={fixed}>
      <div style={{width:100*fixed/total+'%'}}/>
    </div>
    <div className={'mosaic-window'+(zoomed?' zoomed':'')} ref={viewport} aria-busy={load==='loading'}>
      <div className="mosaic-surface">
        <img key={url} src={url} alt={preview?title:''} draggable={false} onLoad={()=>state('ready')} onError={()=>state('failed')}/>
        {load==='ready'&&<div className="mosaic-grid" role={host?'img':'group'} aria-hidden={preview}
          aria-label={host?title+' in progress':'Puzzle pieces. Use arrow keys to move, then Enter to choose.'}
          style={{visibility:preview?'hidden':'visible'}}>
          {tiles.map((piece,slot)=>{
            const locked=piece===slot
            const chosen=slot===source?.slot
            const fresh=locked&&last?.slots.includes(slot)
            const style=locked?undefined:crop(piece,columns,rows)
            const classes='mosaic-tile'+(locked?' fixed':' loose')+(chosen?' chosen':'')+
              (fresh?' fresh':'')+(missed===slot&&!moved?' missed':'')
            const badge=locked&&<span><Check aria-hidden="true"/></span>
            return host?<div key={slot} className={classes} style={style}>{badge}</div>:
              <button key={slot} type="button" className={classes} style={style} data-slot={slot}
                disabled={locked} aria-disabled={busy||locked} aria-pressed={chosen}
                aria-label={`Row ${Math.floor(slot/columns)+1}, column ${slot%columns+1}${locked?', placed':''}`}
                tabIndex={tabStop===slot?0:-1} onFocus={()=>point(slot)}
                onPointerDown={()=>{keyboard.current=false}}
                onKeyDown={e=>{keyboard.current=true;navigate(e,slot)}} onClick={()=>tap(slot)}>{badge}</button>
          })}
          {row!==undefined&&<div aria-hidden="true" className="mosaic-row-hint"
            style={{top:100*row/rows+'%',height:100/rows+'%'}}/>}
        </div>}
        {load!=='ready'&&<div className="mosaic-loading" role="status">
          {load==='loading'?'Loading picture…':<button className="secondary" onClick={()=>{state('loading');reload(n=>n+1)}}>
            <RotateCw/>Reload picture
          </button>}
        </div>}
      </div>
    </div>
    {host?<div className="mosaic-host-info">
      <p>{room.practice?'Everyone can place a piece at any time.':(atCapacity(room)?'':'Scan to join. ')+'Tap a piece on your phone, then tap where it fits.'}</p>
      {recent&&last&&<span aria-live="polite"><CheckCircle2/>{recent.name} placed {last.slots.length===2?'two pieces':'a piece'}.</span>}
    </div>:<>
      <div className="mosaic-instructions">
        {source&&!preview?<span className="mosaic-swatch" style={crop(source.piece,columns,rows)}/>:
          <span className="mosaic-symbol">{preview?<Picture/>:placed?<CheckCircle2/>:<Puzzle/>}</span>}
        <div role="status"><strong>{heading}</strong><p>{detail}</p></div>
        {source&&!preview&&<button className="icon" title="Clear selection" aria-label="Clear selection" disabled={busy} onClick={clear}><X/></button>}
      </div>
      <div className="mosaic-tools">
        <Reference open={preview} show={show}/>
        {source&&!preview&&<button type="button" className="secondary mosaic-hint" aria-pressed={row!==undefined}
          onClick={()=>guide(row===undefined?source:undefined)}><Lightbulb/>{row===undefined?'Show row':'Hide row'}</button>}
        <button type="button" className="secondary" aria-pressed={zoomed} onClick={()=>zoom(!zoomed)}>
          {zoomed?<><ZoomOut/>Zoom out</>:<><ZoomIn/>Zoom in</>}
        </button>
      </div>
      {zoomed&&<p className="mosaic-pan">Scroll across the picture to see more.</p>}
    </>}
  </section>
}

async function makePuzzle(image:string,title:string,total:number,fixed:number,helpers:number){
  const [art,ctx]=await Promise.all([
    loadArt(image),printFrame(1296,'Mosaic',title,total+' pieces'),
  ])
  ctx.drawImage(art,56,260,1328,885)
  ctx.textAlign='right'
  ctx.fillStyle='#D2FF54'
  ctx.font='600 30px Inter, sans-serif'
  ctx.letterSpacing='0px'
  ctx.fillText((fixed===total?'Complete':fixed+' pieces placed')+(helpers>1?'  ·  '+helpers+' contributors':''),1384,1232)
  return png(ctx.canvas)
}

export function MosaicResult({room}:Pick<Props,'room'>){
  const {image,title,fixed,total,helpers}=sceneInfo(room)
  const solved=fixed===total
  const [credits,show]=useState(false)
  const placed=room.mosaic!.placed
  const here=room.players.filter(p=>placed[p.id]>0)
  const other=fixed-here.reduce((n,p)=>n+placed[p.id],0)
  return <section className="mosaic-picture">
    <span>{solved?<><CheckCircle2/>{helpers>1?'Completed together':'Puzzle complete'}</>:<><Picture/>Full picture</>}</span>
    <h1>{title}</h1>
    <img src={image} alt={title} draggable={false}/>
    <p>{fixed} of {total} pieces placed{helpers>1&&<> · <button className="credit-link" onClick={()=>show(true)}>{helpers} contributors</button></>}</p>
    {room.mosaic!.clean&&<p className="mosaic-clean"><Sparkles/>Clean solve · Every swap fit</p>}
    <Poster name={'Taptrum-'+room.mosaic!.scene} describe={title}
      create={()=>makePuzzle(image,title,total,fixed,helpers)}/>
    {credits&&<Modal className="mosaic-credits" close={()=>show(false)}>
      <ModalTitle>Pieces placed</ModalTitle>
      {here.map(p=><div key={p.id}><Face player={p} small/><b>{placed[p.id]}</b></div>)}
      {other>0&&<div>Other guests<b>{other}</b></div>}
      <div>Total<b>{fixed}</b></div>
    </Modal>}
  </section>
}

export default function Mosaic(props:Props){
  if(props.room.phase==='reveal')return <MosaicResult room={props.room}/>
  return <PuzzleBoard key={props.room.mosaic!.scene} {...props}/>
}
