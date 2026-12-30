import {useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode} from 'react'
import {Check, Crown, Lock, RotateCcw, Star, Target} from 'lucide-react'
import {width,height,radius,hz,start,maxAngle,minPower,shoot,validShot,packShot,readShot,starRadius,targetRadius,starPoints} from '../../shared/bank.mjs'
import Avatar,{avatarColors,avatarMarks} from '../Avatar'
import {play} from '../sound'
import {nudge} from '../haptics'
import {reduceMotion} from '../device'
import type {Props} from '../players'
import type {Room} from '../protocol'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import './bank.css'

type Rink=NonNullable<Room['rink']>
type Point={x:number;y:number}
const path=(points:Point[])=>points.map(p=>p.x.toFixed(1)+','+p.y.toFixed(1)).join(' ')
const angleText=(angle:number)=>angle?Math.abs(angle)+'° '+(angle<0?'left':'right'):'Straight ahead'
const aimLimit=(n:number)=>Math.min(maxAngle,Math.max(-maxAngle,Math.round(n)))

function Puck({avatar}:{avatar?:number}){
  const Mark=avatar==null?Target:avatarMarks[avatar]
  return <>
    <circle cy="1.7" r={radius} fill="#0008"/>
    <circle r={radius} stroke="#142035" strokeWidth="1.6" fill={avatar==null?'#fff':avatarColors[avatar]}/>
    <Mark x="-6.2" y="-6.2" size={12.4} color="#141620" strokeWidth={2.55}/>
  </>
}

function RinkView({rink,children,angle,change}:{rink:Rink;children:ReactNode;angle?:number;change?:(angle:number)=>void}){
  const id=useId()
  const {target,star}=rink
  function aim(e:PointerEvent<SVGSVGElement>){
    const box=e.currentTarget.getBoundingClientRect()
    const dx=(e.clientX-box.left)*width/box.width-start.x
    const dy=start.y-(e.clientY-box.top)*height/box.height
    if(Math.hypot(dx,dy)<5)return
    change?.(aimLimit(Math.atan2(dx,Math.max(0,dy))*180/Math.PI))
  }
  function keys(e:KeyboardEvent){
    const step=e.shiftKey?5:1
    const a=angle??0
    const values:Record<string,number>={ArrowLeft:a-step,ArrowDown:a-step,ArrowRight:a+step,ArrowUp:a+step,Home:-maxAngle,End:maxAngle,PageDown:a-10,PageUp:a+10}
    if(typeof values[e.key]!=='number')return
    e.preventDefault()
    change?.(aimLimit(values[e.key]))
    if(!e.repeat)nudge(10)
  }
  const direction=(p:Point)=>(start.y-p.y)+' cm ahead'+(p.x===start.x?'':
    ' and '+Math.abs(start.x-p.x)+' cm '+(start.x>p.x?'left':'right'))+'.'
  const detail='Target '+direction(target)+(star?' Bonus star '+direction(star):'')
  return <div className="bank-ice">
    <svg viewBox={'0 0 '+width+' '+height} className="bank-rink"
      {...(change?{
        role:'slider',tabIndex:0,'aria-label':'Aim the puck','aria-description':detail,
        'aria-valuemin':-maxAngle,'aria-valuemax':maxAngle,'aria-valuenow':angle,'aria-valuetext':angleText(angle??0),
        onKeyDown:keys,onPointerDown:(e:PointerEvent<SVGSVGElement>)=>{
          if(e.button!==0||!e.isPrimary)return
          e.currentTarget.setPointerCapture(e.pointerId)
          aim(e)
        },
        onPointerMove:(e:PointerEvent<SVGSVGElement>)=>{if(e.currentTarget.hasPointerCapture(e.pointerId)&&e.isPrimary)aim(e)},
        onPointerUp:(e:PointerEvent<SVGSVGElement>)=>{if(e.currentTarget.hasPointerCapture(e.pointerId)&&e.isPrimary)nudge(12)},
      }:{role:'img','aria-label':rink.name+'. '+detail})}>
      <defs>
        <pattern id={id+'grid'} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="#c3ebff" strokeOpacity=".105" strokeWidth=".8"/>
        </pattern>
        <linearGradient id={id+'pad'} x2="0" y2="1">
          <stop stopColor="#ff9677"/><stop offset="1" stopColor="#f04555"/>
        </linearGradient>
      </defs>
      <rect width={width} height={height} fill={'url(#'+id+'grid)'}/>
      <g fill="none" stroke="#b1eaff" opacity=".2">
        <path d="M0 160H340M0 280H340M170 0V320" strokeDasharray="4 6"/>
        <circle cx={start.x} cy={start.y} r="23"/>
        <circle cx="170" cy="160" r="56"/>
      </g>
      <g transform={'translate('+target.x+' '+target.y+')'}>
        <circle r={targetRadius} fill="#d2ff5433" stroke="#d2ff54" strokeWidth="2"/>
        <circle r="21" fill="#d2ff5426" stroke="#d2ff54" strokeWidth="2"/>
        <circle r="11" fill="#d2ff54"/>
        <circle r="4" fill="#243528"/>
      </g>
      {rink.bumpers.map(({x,y,r},i)=><g transform={'translate('+x+' '+y+')'} key={i}>
        <circle cy="3" r={r} fill="#821c38" stroke="#12081855" strokeWidth="3"/>
        <circle r={r-1} fill={'url(#'+id+'pad)'} stroke="#ffab96" strokeWidth="2"/>
        <circle r={r*.65} fill="#8420344d" stroke="#ffceb999" strokeWidth="1.5"/>
        <path d="M-5 0H5M0 -5V5" strokeWidth="2.4" strokeLinecap="round" stroke="#ffede3"/>
      </g>)}
      {star&&<g transform={'translate('+star.x+' '+star.y+')'}>
        <circle r={starRadius} fill="#ffc24630" stroke="#ffcf62" strokeWidth="2" strokeDasharray="5 3"/>
        <Star x="-13" y="-13" size="26" fill="#ffcc56" stroke="#ffefa6" strokeWidth="1.7"/>
      </g>}
      {children}
    </svg>
  </div>
}

function Setup({room,busy,action}:Props){
  const rink=room.rink!
  const [draft,setDraft]=useDraft(room)
  const me=room.players.find(p=>p.id===room.me)
  const host=room.me==='host'
  const locked=typeof room.answer==='number'
  const editing=!host&&!locked
  const shot=locked?Number(room.answer):validShot(Number(draft))?Number(draft):packShot(0,50)
  const lock=()=>{if(!locked&&!busy)action({type:'answer',value:shot,round:room.round})}
  // Only an aimed shot counts, never the starting position.
  useLastCall(room,locked||!draft,lock)
  const {angle,power}=readShot(shot)
  const guide=shoot(rink,shot)!
  // Only preview the start of a shot. Aiming helps with the first rail
  // or bumper, but choosing a power and predicting the finish is the game.
  const hint=guide.frames.slice(0,Math.ceil(guide.frames.length*.4))
  return <div className="bank-play">
    <RinkView rink={rink} angle={angle} change={editing?a=>setDraft(String(packShot(a,power))):undefined}>
      {!host&&<polyline points={path(hint)} stroke="white" strokeWidth="3.5" strokeDasharray="1 9" strokeLinecap="round" fill="none"/>}
      <g transform={'translate('+start.x+' '+start.y+')'}><Puck avatar={me?.avatar}/></g>
    </RinkView>
    <div className="bank-info">
      <h1>{host?rink.name:locked?'Shot locked in':rink.star?<span className="bank-star"><Star/>Star shot · +{starPoints}</span>:'Aim for the target'}</h1>
      {host?<><p>{rink.star?'Cross the star and stop inside the target for '+starPoints+' extra points.':
        'Tap the rink to aim, choose your power and lock in. Bounce off the round bumpers or the rails.'}</p>
        <p className="bank-bonus"><Target/>Closest puck gets 250 extra points</p>
      </>:locked?<><p role="status"><Lock/>{angleText(angle)} · {power}% power</p><p>Everyone shoots together.</p></>:<>
        <p>{rink.star?'Cross the star and stop inside the target.':'Tap or drag to aim. Bounce off the rails and bumpers.'}</p>
        <label className="bank-power"><span>Power <small>{angleText(angle)}</small><strong>{power}%</strong></span>
          <input type="range" aria-label="Shot power" aria-valuetext={power+' percent'}
            min={minPower} max={100} value={power} style={{'--power':(power-minPower)*100/(100-minPower)+'%'} as CSSProperties}
            onPointerUp={e=>{if(e.isPrimary&&e.button===0)nudge(10)}}
            onKeyDown={e=>{if(!e.repeat&&/^(Arrow(Up|Down|Left|Right)|Home|End|PageUp|PageDown)$/.test(e.key))nudge(10)}}
            onChange={e=>setDraft(String(packShot(angle,Number(e.target.value))))}/>
        </label>
        <button className="primary bank-lock" disabled={busy}
          onClick={lock}><Check/>Lock in shot</button>
      </>}
    </div>
  </div>
}

function Race({room,repeat,again}:{room:Room;repeat:boolean;again:()=>void}){
  const rink=room.rink!
  const [race]=useState(()=>{
    const lanes=(rink.ranking??[]).map(row=>{
      const shot=room.answers?.[row.id]
      const {frames,bumps}=shoot(rink,shot)!
      return {...row,frames,bumps,...readShot(shot),player:room.players.find(p=>p.id===row.id)!}
    })
    // The server sets a shared start time. Refreshing a finished shot
    // should show its result immediately, not restart the animation.
    const wait=repeat?130:(rink.launchAt??room.serverNow)-room.serverNow
    const last=Math.max(0,...lanes.map(p=>p.frames.length-1))
    const reduce=reduceMotion()
    return {lanes,wait,last,reduce,animate:!reduce&&last>0&&wait+last*1000/hz>0}
  })
  const {lanes,wait,last}=race
  const [moving,setMoving]=useState(race.animate)
  const [focus,choose]=useState<string>()
  const own=lanes.find(s=>s.id===room.me)
  const top=lanes[0]
  const selected=lanes.find(s=>s.id===focus)??own??top
  const host=room.me==='host'
  const rows=own&&!host&&lanes.indexOf(own)>1?[top,own,...lanes.filter(s=>s!==top&&s!==own)]:lanes
  const speaker=!room.display&&!(room.practice&&host)
  const layer=useRef<SVGGElement>(null)
  useLayoutEffect(()=>{
    if(!race.animate)return
    const at=performance.now()+wait
    const movers=Array.from(layer.current!.querySelectorAll<SVGGElement>('[data-puck]'))
    const trails=Array.from(layer.current!.querySelectorAll<SVGPolylineElement>('[data-tail]'))
    const hits=new Set(lanes.flatMap(s=>s.bumps))
    let timer=0,previous=0
    const update=(now:number)=>{
      const frame=Math.max(0,Math.floor((now-at)*hz/1000))
      for(const [index,s] of lanes.entries()){
        const i=Math.min(frame,s.frames.length-1)
        const {x,y}=s.frames[i]
        const puck=movers[index]
        puck.setAttribute('transform','translate('+x+' '+y+')')
        trails[index].setAttribute('points',path(s.frames.slice(Math.max(0,i-14),i+1)))
      }
      if(speaker&&frame-previous<14){
        for(let i=previous+1;i<=frame;i++)if(hits.has(i)){play('knock');break}
      }
      previous=frame
      if(frame<last)timer=requestAnimationFrame(update)
      else{
        setMoving(false)
        if(speaker&&!repeat)play(own?.closest?'correct':'reveal')
      }
    }
    update(performance.now())
    return ()=>cancelAnimationFrame(timer)
  },[race,lanes,wait,last,own,speaker,repeat])
  const ties=lanes.filter(s=>s.closest).length
  const heading=!top?'No shots this round':moving?'Pucks away!':ties>1?'Joint closest':
    own?.closest?'You’re closest!':top.player.name+' is closest'
  return <div className={'bank-play bank-results'+(moving?' rolling':'')}>
    <RinkView rink={rink}>
      {!moving&&selected&&<polyline className="bank-route" points={path(selected.frames)} stroke={avatarColors[selected.player.avatar]}
        fill="none" strokeDasharray="4 5" strokeWidth="2.5" strokeLinecap="round"/>}
      <g ref={layer}>
        {moving&&lanes.map(s=><polyline key={s.id} data-tail="" fill="none" stroke={avatarColors[s.player.avatar]} opacity=".62" strokeWidth="4" strokeLinecap="round"/>)}
        {lanes.map(s=>{
          const {x,y}=moving?start:s.frames[s.frames.length-1]
          return <g key={s.id} data-puck="" transform={'translate('+x+' '+y+')'}
            opacity={(moving&&!host&&own&&s!==own)||(!moving&&s!==selected&&!s.closest) ? .48 : 1}>
            <Puck avatar={s.player.avatar}/>
          </g>
        })}
      </g>
      {!moving&&selected&&<g transform={'translate('+selected.frames.at(-1)!.x+' '+selected.frames.at(-1)!.y+')'}>
        <circle fill="none" r="13" stroke="#fff" strokeWidth="2"/>
        <Puck avatar={selected.player.avatar}/>
      </g>}
    </RinkView>
    <div className="bank-info">
      <h1 aria-live="polite">{heading}</h1>
      {!top?<p>Lock your shot before time runs out.</p>:moving?
        <p>{rink.name} · {lanes.length} {lanes.length===1?'puck':'pucks'}</p>:<>
          <p>{!host&&!own?'You missed this shot. ':''}{top.distance} cm from center · +250 bonus</p>
          {selected&&<p className="bank-analysis" role="status">
            {selected.id===room.me?'Your shot':selected.player.name} · {angleText(selected.angle)} · {selected.power}%
            {selected.star&&<span className="bank-star"><Star/>{selected.star==='won'?'+'+starPoints:'Missed target'}</span>}
          </p>}
          <div className={'bank-ranks'+(lanes.length>6?' long':'')} role="group" aria-label="Show a puck’s path">
            {rows.map(s=><button key={s.id} className={s.closest?'closest':undefined} aria-pressed={s===selected} onClick={()=>choose(s.id)}
              aria-label={'Show '+s.player.name+'’s path, '+s.distance+' cm, '+s.gain+' points'+(s.closest?', closest':'')+(s.star==='won'?', star bonus':'')}>
              <Avatar index={s.player.avatar} size={25}/><b>{s.id===room.me?'You':s.player.name}</b>
              {(s.star==='won'||s.closest)&&<span className="bank-awards" aria-hidden="true">
                {s.star==='won'&&<Star className="bank-star"/>}{s.closest&&<Crown/>}
              </span>}<strong>{s.distance} cm</strong>
            </button>)}
          </div>
          {!room.display&&<div className="bank-review">
            <span>{lanes.length>4?lanes.length+' shots · Tap a name':'Tap a name to see the path'}</span>
            {!race.reduce&&<button className="secondary small" onClick={again}><RotateCcw/>Replay</button>}
          </div>}
        </>}
    </div>
  </div>
}

export default function BankShot(props:Props){
  const [repeat,restart]=useState(0)
  return <section className="bank-shot">
    {props.room.phase==='reveal'?
      <Race key={repeat} room={props.room} repeat={repeat>0} again={()=>restart(n=>n+1)}/>:<Setup {...props}/>}
  </section>
}
