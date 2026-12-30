import {useRef,useState,type CSSProperties,type MouseEvent,type PointerEvent} from 'react'
import {Check,CheckCircle2,ChevronLeft,ChevronRight,Image,Lock,Mic,Plus,Shapes,WifiOff,X} from 'lucide-react'
import {itemArt,objectLabel} from '../../shared/shelf.mjs'
import {pictureCells,pictureValid} from '../../shared/picture.mjs'
import {Face,type Props} from '../players'
import type {Room} from '../protocol'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import {nudge} from '../haptics'
import './picture.css'

type Collage=NonNullable<Room['collage']>

function Piece({id}:{id:string}){
  const [loaded,setLoaded]=useState(false)
  return <>
    {!loaded&&<span className="piece-fallback">{objectLabel(id)}</span>}
    <img alt="" src={itemArt(id)} hidden={!loaded} draggable={false} onLoad={()=>setLoaded(true)}/>
  </>
}

function Grid({collage,board='',place,label,compare=false,selected,over}:{
  collage:Collage;board?:string;place?:(cell:string)=>void;label:string;compare?:boolean;selected?:number;over?:string
}){
  const {columns,items,target}=collage
  const cells=[...pictureCells(columns)].map((c,i)=>{
    const index=board.indexOf(c)
    const id=items[index]
    const hit=compare&&id&&target?.[index]===c
    const location='Row '+(Math.floor(i/columns)+1)+', column '+(i%columns+1)
    const description=location+', '+(id?objectLabel(id):'empty')+(compare&&id?(hit?', matched':', misplaced'):'')
    return {c,id,hit,index,description}
  })
  // Static grids become a single description in the paired TV transcript.
  const text=place?label:[label,...cells.filter(cell=>cell.id).map(cell=>cell.description)].join('. ')
  return <div className="picture-grid" role={place?'group':'img'} aria-label={text}>
    {cells.map(({c,id,hit,index,description})=>{
      const piece=id?<Piece key={id} id={id}/>:null
      if(place)return <button key={c} className={'picture-cell'+(id?' occupied':'')+(over===c?' picture-drop':'')}
        data-square={c} data-piece={id?index:undefined} aria-pressed={id?selected===index:undefined}
        aria-label={description} onClick={()=>place(c)}>
        {piece??<Plus aria-hidden="true"/>}
      </button>
      return <div key={c} className={'picture-cell'+(!id?'':!compare?' occupied':hit?' picture-hit':' picture-miss')}>
        {piece}
        {compare&&id&&(hit?<Check aria-hidden="true"/>:<X aria-hidden="true"/>)}
      </div>
    })}
  </div>
}

// A tap still works on every square. A deliberate drag snaps the preview
// to a cell and commits only on release, never while passing over it.
function usePieceDrag(place:(cell:string,index:number)=>void){
  type Drag={pointer:number;piece:number;x:number;y:number;moving:boolean}
  const held=useRef<Drag|undefined>(undefined)
  const ignoreTap=useRef(false)
  const [preview,show]=useState<{piece:number;over?:string}>()
  function begin(e:PointerEvent){
    if(!e.isPrimary||e.button!==0)return
    ignoreTap.current=false
    const source=(e.target as Element).closest<HTMLElement>('[data-piece]')
    if(!source)return
    held.current={pointer:e.pointerId,piece:Number(source.dataset.piece),x:e.clientX,y:e.clientY,moving:false}
    source.setPointerCapture(e.pointerId)
  }
  function square(e:PointerEvent){
    const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-square]')
    if(cell&&e.currentTarget.contains(cell))return cell.dataset.square
  }
  function move(e:PointerEvent){
    const item=held.current
    if(!item||item.pointer!==e.pointerId)return
    if(!item.moving&&Math.hypot(item.x-e.clientX,item.y-e.clientY)<7)return
    item.moving=true
    const over=square(e)
    if(!preview||preview.over!==over)show({piece:item.piece,over})
  }
  function finish(e:PointerEvent){
    const item=held.current
    if(!item||item.pointer!==e.pointerId)return
    held.current=undefined
    if(!item.moving)return
    ignoreTap.current=true
    show(undefined)
    const target=e.type==='pointerup'&&square(e)
    if(target)place(target,item.piece)
  }
  function suppress(e:MouseEvent){
    if(ignoreTap.current&&e.detail>0){e.preventDefault();e.stopPropagation()}
    ignoreTap.current=false
  }
  return {preview,events:{onPointerDown:begin,onPointerMove:move,onPointerUp:finish,onPointerCancel:finish,
    onLostPointerCapture:finish,onClickCapture:suppress}}
}

function Builder({room,busy,action}:Props){
  const collage=room.collage!
  const {guide,substitute,items,columns}=collage
  const speaker=room.players.find(p=>p.id===(substitute??guide))!
  const [draft,edit]=useDraft(room)
  const [selection,select]=useState<number>()
  const board=pictureValid(draft,columns,true)?draft:'.'.repeat(items.length)
  const selected=selection??board.indexOf('.')
  const complete=!board.includes('.')
  const {preview,events}=usePieceDrag(place)
  const active=preview?.piece??selected
  const lock=()=>{if(complete&&!busy)action({type:'answer',value:board,round:room.round})}
  useLastCall(room,false,()=>{if(!busy&&/[^.]/.test(board))action({type:'answer',value:board,round:room.round})})
  // An empty square accepts the selected piece. On an occupied square,
  // swap two pieces or put the displaced one back in the player's hand.
  function place(cell:string,moving=selected){
    if(busy)return
    const from=board.indexOf(cell)
    if(moving===-1||from===moving){
      if(from!==-1){select(from===moving?undefined:from);nudge(8)}
      return
    }
    const next=[...board]
    if(from!==-1)next[from]=board[moving]
    next[moving]=cell
    const displaced=from!==-1&&next[from]==='.'
    select(displaced?from:undefined)
    edit(next.join(''))
    nudge(14)
  }
  return <div className="picture-workbench" {...events}>
    <div className="picture-directions">
      <h1>{speaker.connected?'Listen to '+speaker.name:speaker.name+' is offline'}</h1>
      <p role="status">{active<0?'Tap or drag a piece to move it.':
        (preview?'Drop the ':'Tap a square for the ')+objectLabel(items[active]).toLowerCase()+'.'}</p>
    </div>
    <Grid collage={collage} board={board} label="Your picture" place={place} selected={active} over={preview?.over}/>
    <div className="picture-tray" role="group" aria-label="Choose a piece">
      {items.map((id,i)=><button key={id} data-piece={i} aria-pressed={i===active}
        aria-label={objectLabel(id)+(board[i]!=='.'?', placed':'')}
        onClick={()=>{select(i===selected&&complete?undefined:i);nudge(8)}}>
        <Piece id={id}/>
        {board[i]!=='.'&&<Check aria-hidden="true"/>}
      </button>)}
    </div>
    <button className="primary" disabled={!complete||busy}
      onClick={lock}>
      <Lock/>Lock in picture
    </button>
  </div>
}

function Gallery({room}:{room:Room}){
  const collage=room.collage!
  const {rows=[],target,items}=collage
  const mine=rows.find(row=>row.id===room.me)
  const [page,go]=useState(0)
  const pictures=mine?[mine,...rows.filter(row=>row!==mine)]:rows
  const showing=pictures[page]
  const total=rows.length*items.length
  const hits=rows.reduce((sum,row)=>sum+row.hits,0)
  const team=hits+' of '+total+' pieces matched'
  const solved=hits===total&&total>0
  const heading=!total?'No boards this turn':solved?'Picture perfect!':
    mine&&mine===showing?mine.board?mine.hits+' of '+items.length+' in place':'Time ran out':team
  function picture(row:typeof rows[number]){
    const name=mine===row?'You':room.players.find(p=>p.id===row.id)?.name??'Builder'
    return <article key={row.id} className={row===showing?'picture-visible':''}>
      <h2><span>{name}</span><b className={row.hits===items.length?'flawless':''}>{row.hits}/{items.length}</b></h2>
      {row.board?<Grid label={name} collage={collage} board={row.board} compare/>:
        <div className="picture-blank">No picture</div>}
    </article>
  }
  return <div className="picture-gallery">
    <h1>{heading}</h1>
    {!!total&&<p>{solved||mine&&mine===showing?'As a team, you matched '+hits+' of '+total+' pieces.':hits?'Squares with a check match the original.':'Compare the positions with the original.'}</p>}
    <div className="picture-wall">
      <article className="picture-original">
        <h2><Image aria-hidden="true"/>Original</h2>
        <Grid label="Original" collage={collage} board={target}/>
      </article>
      {pictures.map(picture)}
    </div>
    {!room.display&&pictures.length>1&&<div className="picture-pages">
      <button aria-label="Previous picture" onClick={()=>go((page+pictures.length-1)%pictures.length)}><ChevronLeft/></button>
      <span role="status" aria-label={(room.players.find(p=>p.id===showing.id)?.name??'Builder')+', '+showing.hits+' of '+items.length+' matched'}>
        Picture {page+1} of {pictures.length}
      </span>
      <button aria-label="Next picture" onClick={()=>go((page+1)%pictures.length)}><ChevronRight/></button>
    </div>}
  </div>
}

function Speaker({room}:{room:Room}){
  const collage=room.collage!
  const {target,guide,substitute}=collage
  const members=room.players.filter(p=>p.id!==guide&&!p.left)
  const speaker=room.players.find(p=>p.id===(substitute??guide))!
  const waiting=members.filter(p=>!p.answered&&p.connected).length
  if(room.me==='host')return <div className="picture-stage">
    <div className="picture-lead">
      {speaker.connected?<Mic/>:<WifiOff/>}
      <h1>{speaker.connected?'Listen to '+speaker.name:speaker.name+' is offline'}</h1>
      <p>{substitute?'Your stand-in guide is describing the original. Keep building on your phone.':
        speaker.connected?'Rebuild the hidden picture on your phone. Tap a piece, then a square.':
        'The guide can rejoin. The host can pause the clock or compare pictures now.'}</p>
    </div>
    <div className="picture-roster">
      {members.map(p=><div key={p.id} className={p.answered?'is-ready':''}>
        <Face player={p} small me={room.me}/>
        {p.answered?<CheckCircle2 aria-label="Picture locked"/>:<i role="img" aria-label="Waiting"/>}
      </div>)}
    </div>
  </div>
  const guiding=room.me===(substitute??guide)
  return <div className="picture-hold">
    <div className="picture-directions">
      <h1>{guiding?substitute?'You’re the stand-in guide':'Describe this picture':'Picture locked in'}</h1>
      <p>{guiding?substitute?'Your board is locked. Describe this original without naming the objects.':
        'Use colors, shapes and positions. Keep object names secret.':'Keep your picture hidden until the reveal.'}</p>
    </div>
    <Grid label={guiding?'Secret picture':'Your picture'} collage={collage} board={guiding?target:String(room.answer)}/>
    <p role="status">{waiting?waiting+(waiting===1?' person is':' people are')+' still building.':
      members.some(p=>!p.connected&&!p.answered)?'Waiting for builders to reconnect.':'Ready to compare.'}</p>
  </div>
}

export function PictureResult({room}:{room:Room}){
  const {hits,total,perfect}=room.team!
  return <>
    <Shapes className="trophy"/>
    <h1>{perfect===room.total?'Every picture matched!':!total?'No pictures locked':hits+' of '+total+' pieces matched'}</h1>
    <p>Same Picture? · Team result</p>
    <div className="team-totals">
      <div><strong>{hits} / {total}</strong><span>Pieces in place</span></div>
      <div><strong>{perfect} / {room.total}</strong><span>Perfect rounds</span></div>
    </div>
  </>
}

export default function SamePicture(props:Props){
  const {room}=props
  const {guide,columns}=room.collage!
  const building=room.me!=='host'&&room.me!==guide&&room.answer===undefined
  return <section className="picture-round" style={{'--columns':columns} as CSSProperties}>
    {room.phase==='reveal'?<Gallery room={room}/>:building?<Builder {...props}/>:<Speaker room={room}/>}
  </section>
}
