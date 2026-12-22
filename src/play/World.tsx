import {useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react'
import {Crosshair, Globe2, MapPin, Minus, Plus} from 'lucide-react'

export type Geo=[number,number]
export type Mark={id:string;point:Geo;name:string;rank:number}
type View={x:number;y:number;zoom:number}
type Props={pin?:Geo;choose?:(point:Geo)=>void;marks:Mark[];focus?:string;target?:Geo;overview?:boolean}

const whole={x:0,y:10,zoom:1}
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
// Equirectangular artwork spans 360 × 150 degrees, from 85°N to 65°S.
function bound(view:View,aspect:number):View{
  const zoom=clamp(view.zoom,1,24)
  const x=180/zoom
  const y=x/aspect
  return {
    x:clamp(view.x,-180+x,180-x),
    y:y>=75?10:clamp(view.y,-65+y,85-y),
    zoom,
  }
}
const limit=([x,y]:Geo):Geo=>[clamp(x,-180,180),clamp(y,-65,85)]
const middle=(a:Geo,b:Geo):Geo=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
const distance=(a:Geo,b:Geo)=>Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))
function fit(target:Geo,other:Geo|undefined,aspect:number){
  const [x,y]=other?middle(target,other):target
  const span=other?Math.max(Math.abs(target[0]-other[0]),Math.abs(target[1]-other[1])*aspect):35
  return bound({x,y,zoom:Math.min(16,240/Math.max(1,span))},aspect)
}
// The paired display is passive. Keep the destination and every pin in
// view, including guesses at the date line or the edges of the artwork.
function fitGroup(target:Geo,marks:Mark[],w:number,h:number):View{
  const xs=[target[0],...marks.map(m=>m.point[0])]
  const ys=[target[1],...marks.map(m=>m.point[1])]
  const west=Math.min(...xs),east=Math.max(...xs)
  const south=Math.min(...ys),north=Math.max(...ys)
  const pad=Math.min(20,w/4,h/4)
  const unit=Math.min(16*w/360,(w-2*pad)/Math.max(1,east-west),(h-2*pad)/Math.max(1,north-south))
  const zoom=unit*360/w
  // Prefer showing artwork to blank margins. Let the camera go a few
  // pixels past an edge when a pin would otherwise be cropped there.
  const center=bound({x:(west+east)/2,y:(north+south)/2,zoom},w/h)
  const dx=(w/2-pad)/unit,dy=(h/2-pad)/unit
  return {x:clamp(center.x,east-dx,west+dx),y:clamp(center.y,north-dy,south+dy),zoom}
}
function coord(n:number,positive:string,negative:string){
  return Math.abs(n).toFixed(1)+'°'+(n<0?negative:positive)
}
export const labelOf=([x,y]:Geo)=>coord(y,'N','S')+' · '+coord(x,'E','W')

export default function World({pin,choose,marks,focus,target,overview}:Props){
  const area=useRef<HTMLDivElement>(null)
  const [width,resize]=useState({w:360,h:150})
  const [camera,move]=useState<View>()
  const touches=useRef(new Map<number,Geo>())
  const dragged=useRef(false)
  const anchor=useRef<Geo>([0,0])
  const {w,h}=width
  const aspect=w/h
  const selected=marks.find(p=>p.id===focus)
  const view=overview&&target&&marks.length?fitGroup(target,marks,w,h):
    bound(camera??(target?fit(target,selected?.point,aspect):whole),aspect)
  const unit=w*view.zoom/360
  const screen=([x,y]:Geo):Geo=>[w/2+(x-view.x)*unit,h/2+(view.y-y)*unit]
  const geo=([x,y]:Geo):Geo=>[view.x+(x-w/2)/unit,view.y-(y-h/2)/unit]
  const corner=screen([-180,85])
  const pos=(point:Geo)=>{const [left,top]=screen(point);return {left,top}}
  useLayoutEffect(()=>{
    const el=area.current!
    const fit=()=>{
      // A hidden practice pane has no box. Keep a valid projection until
      // the player switches screens and ResizeObserver can measure it.
      const w=el.clientWidth,h=el.clientHeight
      if(w&&h)resize({w,h})
    }
    fit()
    const observer=new ResizeObserver(fit)
    observer.observe(el)
    return ()=>observer.disconnect()
  },[])
  useLayoutEffect(()=>move(undefined),[focus,!!target])
  function zoom(factor:number,center?:Geo){
    const [x,y]=center??[view.x,view.y]
    move(bound({x,y,zoom:view.zoom*factor},aspect))
  }
  function point(e:PointerEvent<HTMLDivElement>):Geo{
    // The shared screen zooms the whole round. Count in the map's own pixels.
    const rect=e.currentTarget.getBoundingClientRect()
    const scale=e.currentTarget.offsetWidth/rect.width
    return [(e.clientX-rect.left)*scale,(e.clientY-rect.top)*scale]
  }
  function begin(e:PointerEvent<HTMLDivElement>){
    if(e.button!==0||touches.current.size>=2)return
    e.currentTarget.setPointerCapture(e.pointerId)
    anchor.current=point(e)
    dragged.current=touches.current.size>0
    touches.current.set(e.pointerId,anchor.current)
  }
  function drag(e:PointerEvent<HTMLDivElement>){
    const pressed=touches.current
    const previous=pressed.get(e.pointerId)
    if(!previous)return
    const p=point(e)
    if(!dragged.current&&distance(p,anchor.current)<6)return
    dragged.current=true
    const other=[...pressed.entries()].find(([id])=>id!==e.pointerId)?.[1]
    pressed.set(e.pointerId,p)
    move(camera=>{
      const prev=camera??view
      const before=other?middle(previous,other):previous
      const after=other?middle(p,other):p
      const factor=other?distance(p,other)/distance(previous,other):1
      const next=clamp(prev.zoom*factor,1,24)
      const a=w*prev.zoom/360,b=w*next/360
      return bound({
        x:prev.x+(before[0]-w/2)/a-(after[0]-w/2)/b,
        y:prev.y-(before[1]-h/2)/a+(after[1]-h/2)/b,
        zoom:next,
      },aspect)
    })
  }
  function finish(e:PointerEvent<HTMLDivElement>){
    if(!touches.current.delete(e.pointerId))return
    if(e.type!=='pointerup'||dragged.current)return
    const pin=geo(point(e))
    if(pin[1]>85||pin[1]<-65)return
    if(choose)choose(limit(pin))
    // A second tap can place the marker precisely under the fingertip.
    if(view.zoom<1.5)zoom(2.8,pin)
    else if(!choose)zoom(1,pin)
  }
  function key(e:KeyboardEvent<HTMLDivElement>){
    const [x,y]=pin&&choose?pin:[view.x,view.y]
    const step=(e.shiftKey?16:3)/view.zoom
    const dirs:Record<string,Geo>={ArrowUp:[x,y+step],ArrowDown:[x,y-step],ArrowLeft:[x-step,y],ArrowRight:[x+step,y]}
    const to=dirs[e.key]
    if(to){
      const dest=limit(to)
      choose?.(dest)
      zoom(1,dest)
    }else if(e.key==='+'||e.key==='=')zoom(2,[x,y])
    else if(e.key==='-')zoom(.5,[x,y])
    else if(e.key==='Home')move(whole)
    else return
    e.preventDefault()
  }
  const occupied=marks.filter(m=>m!==selected)
  if(selected)occupied.push(selected)
  const center=target??pin
  return <div className="earth">
    <div className="earth-frame" ref={area} role="application"
      aria-label={choose?'World map. Tap or use the arrow keys to drop a pin. Plus and minus zoom.':'World map. Drag to move or use the arrow keys.'}
      tabIndex={0} onPointerDown={begin} onPointerMove={drag} onPointerUp={finish}
      onPointerCancel={finish} onLostPointerCapture={finish} onKeyDown={key}>
      <img src="/atlas.svg" alt="" draggable={false} style={{width:360*unit,height:150*unit,left:corner[0],top:corner[1]}}/>
      {target&&<svg className="pin-lines" width={w} height={h} aria-hidden="true">
        {occupied.map(m=>{
          const [x,y]=screen(m.point),[a,b]=screen(target)
          if(Math.abs(m.point[0]-target[0])>180)return null
          return <line key={m.id} x1={x} y1={y} x2={a} y2={b} className={selected===m?'selected':''}/>
        })}
      </svg>}
      {pin&&!target&&<span className="my-map-pin" style={pos(pin)}><MapPin/></span>}
      {occupied.map(m=><span key={m.id} className={'city-pin'+(selected===m?' selected':'')}
        style={pos(m.point)} title={m.name}>{m.rank}</span>)}
      {target&&<span className="city-destination" style={pos(target)}><Crosshair/></span>}
    </div>
    <div className="map-tools">
      <button aria-label="Show world" disabled={view.zoom===1} onClick={()=>move(whole)}><Globe2/></button>
      <button aria-label={target?'Center on city':'Center on my pin'} disabled={!center}
        onClick={()=>{if(center)move(bound({x:center[0],y:center[1],zoom:Math.max(view.zoom,4)},aspect))}}><Crosshair/></button>
      <span aria-live="polite">{pin&&!target?labelOf(pin):Math.round(view.zoom*10)/10+'×'}</span>
      <button aria-label="Zoom out" disabled={view.zoom<=1} onClick={()=>zoom(.5)}><Minus/></button>
      <button aria-label="Zoom in" disabled={view.zoom>=24} onClick={()=>zoom(2)}><Plus/></button>
    </div>
  </div>
}
