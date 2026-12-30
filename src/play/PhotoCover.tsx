import {useEffect,useLayoutEffect,useRef,useState,type PointerEvent} from 'react'
import {Check,Undo2} from 'lucide-react'
import {Modal,ModalTitle} from '../Dialog'

type Point={x:number;y:number}
type Stroke={points:Point[];width:number}
const brushes=['Small','Medium','Large']
const clamp=(n:number,max:number)=>Math.max(0,Math.min(max,n))

// Draw opaque pixels directly over the local copy. The canvas that the
// player checks is the only source used to prepare the next JPEG.
function draw(ctx:CanvasRenderingContext2D,{points,width}:Stroke){
  const [start,...rest]=points
  ctx.fillStyle=ctx.strokeStyle='#101016'
  ctx.beginPath()
  ctx.arc(start.x,start.y,width/2,0,2*Math.PI)
  ctx.fill()
  ctx.lineWidth=width
  ctx.lineCap=ctx.lineJoin='round'
  ctx.beginPath()
  ctx.moveTo(start.x,start.y)
  for(const p of rest)ctx.lineTo(p.x,p.y)
  ctx.stroke()
}

type Props={preview:string;paused:boolean;close:()=>void;apply:(canvas:HTMLCanvasElement)=>void}
export default function PhotoCover({preview,paused,close,apply}:Props){
  const surface=useRef<HTMLCanvasElement>(null)
  const current=useRef<(Stroke&{id:number})|null>(null)
  const [source,show]=useState<HTMLImageElement>()
  const [strokes,paint]=useState<Stroke[]>([])
  const [size,choose]=useState(1)
  const [error,warn]=useState('')
  const [cursor,aim]=useState({x:.5,y:.5})
  const width=source?.naturalWidth??1,height=source?.naturalHeight??1
  const brush=Math.max(2,Math.round(Math.min(width,height)*[.09,.18,.33][size]))
  useEffect(()=>{
    const image=new Image()
    image.onload=()=>show(image)
    image.onerror=()=>warn('Couldn’t open this preview. Try another photo.')
    image.src=preview
    return ()=>{image.onload=null;image.onerror=null}
  },[preview])
  useLayoutEffect(()=>{
    if(paused){
      const stroke=current.current
      current.current=null
      if(stroke)paint(previous=>[...previous,stroke])
      return
    }
    if(!source)return
    const ctx=surface.current?.getContext('2d')
    if(!ctx){warn('Couldn’t prepare this preview. Try another photo.');return}
    ctx.drawImage(source,0,0)
    for(const stroke of strokes)draw(ctx,stroke)
  },[source,strokes,paused])

  function point(event:PointerEvent){
    const box=surface.current!.getBoundingClientRect()
    return {x:clamp((event.clientX-box.left)*width/box.width,width),
      y:clamp((event.clientY-box.top)*height/box.height,height)}
  }
  function begin(event:PointerEvent<HTMLButtonElement>){
    if(!event.isPrimary||event.button!==0||current.current)return
    const stroke={id:event.pointerId,width:brush,points:[point(event)]}
    current.current=stroke
    event.currentTarget.setPointerCapture(event.pointerId)
    draw(surface.current!.getContext('2d')!,stroke)
  }
  function extend(event:PointerEvent){
    const stroke=current.current
    if(!stroke||stroke.id!==event.pointerId)return
    const points=[stroke.points.at(-1)!,point(event)]
    stroke.points.push(points[1])
    draw(surface.current!.getContext('2d')!,{width:stroke.width,points})
  }
  function finish(event:PointerEvent){
    const stroke=current.current
    if(stroke?.id!==event.pointerId)return
    current.current=null
    paint(previous=>[...previous,stroke])
  }
  function save(){
    if(!surface.current||current.current)return
    try{apply(surface.current)}
    catch{warn('Couldn’t apply those covers. Choose a different photo or pass.')}
  }
  if(paused)return null
  return <Modal close={close} className="photo-cover">
    <ModalTitle>Cover details</ModalTitle>
    <div className="cover-sheet">
      <p>Tap or drag over anything private. Check the preview before sharing.</p>
      <div className="cover-board">
        <button aria-label="Cover photo details. Move with arrow keys and press Space to mark." disabled={!source||!!error}
          onPointerDown={begin} onPointerMove={extend} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
          onClick={event=>{
            if(!event.detail)paint(previous=>[...previous,{width:brush,points:[{x:cursor.x*width,y:cursor.y*height}]}])
          }}
          onKeyDown={event=>{
            const dx=Number(event.key==='ArrowRight')-Number(event.key==='ArrowLeft')
            const dy=Number(event.key==='ArrowDown')-Number(event.key==='ArrowUp')
            if(!dx&&!dy)return
            event.preventDefault()
            aim(pos=>({x:clamp(pos.x+dx*.04,1),y:clamp(pos.y+dy*.04,1)}))
          }}>
          <canvas ref={surface} width={width} height={height}/>
          <i aria-hidden style={{left:cursor.x*100+'%',top:cursor.y*100+'%',width:100*brush/width+'%'}}/>
        </button>
      </div>
      <div className="cover-sizes" role="group" aria-label="Cover size">
        {brushes.map((label,i)=><button key={label} aria-pressed={size===i} onClick={()=>choose(i)}>{label}</button>)}
      </div>
      {error&&<p role="alert" className="form-error">{error}</p>}
      <div className="cover-actions">
        <button className="secondary" disabled={!strokes.length} onClick={()=>paint(items=>items.slice(0,-1))}><Undo2/>Undo</button>
        <button className="primary" disabled={!strokes.length||!!error} onClick={save}><Check/>Apply</button>
      </div>
    </div>
  </Modal>
}
