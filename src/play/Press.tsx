import {useEffect,useRef,useState,type ReactNode} from 'react'
import {ArrowUp,Check,Gamepad2,Send,Undo2,X} from 'lucide-react'
import {directions,forms,inks,pressMatches,stamps,validPrint} from '../../shared/press.mjs'
import {Face,type Props} from '../players'
import type {Room} from '../protocol'
import {play} from '../sound'
import {remaining} from './round'
import {useDraft} from './useDraft'
import {useDisplayPages} from './useDisplayPages'
import './press.css'

// Each mark has a distinct silhouette and a single upright orientation.
// Marks are drawn one at a time, never as a list.
/* oxlint-disable react/jsx-key */
const marks=[
  <path d="M4 25 32 3l28 22-9 11-19-15-19 15Zm0 24 28-22 28 22-9 11-19-15-19 15Z"/>,
  <path d="M32 61C12 58 1 41 4 17c9 1 16 6 19 13C19 16 25 7 32 3c7 4 13 13 9 27 3-7 10-12 19-13 3 24-8 41-28 44Z"/>,
  <><circle cx="32" cy="15" r="12"/><path d="M3 25h12a17 17 0 0 0 34 0h12a29 29 0 0 1-58 0Z"/><rect x="20" y="57" width="24" height="6" rx="3"/></>,
  <path d="M5 59V32a27 27 0 1 1 54 0v27H44V32a12 12 0 0 0-24 0v27Zm21 0V36a6 6 0 0 1 12 0v23Z"/>,
]
/* oxlint-enable react/jsx-key */

function Mark({shape,turn=0}:{shape:number;turn?:number}){
  return <svg className="stamp-mark" viewBox="0 0 64 64" aria-hidden="true" fill="currentColor">
    <g transform={`rotate(${turn*90} 32 32)`}>{marks[shape]}</g>
  </svg>
}

function Dots({ink}:{ink:number}){
  return <span className="stamp-dots" aria-hidden="true">{inks.slice(0,ink+1).map(i=><i key={i.name}/>)}</span>
}

function Arrow({turn}:{turn:number}){
  return <ArrowUp aria-hidden="true" style={{transform:`rotate(${turn*90}deg)`}}/>
}

type Side='shape'|'ink'
type Selection={shape?:number;turn?:number;ink?:number;ready?:Side}
type Desk=Selection&{line:string;history?:string[];editing?:{slot:number;resume:Selection}}
type Move={type:'shape'|'turn'|'ink'|'edit';index:number}|{type:'confirm';side:Side}|{type:'undo'}|{type:'cycle'}

function complete(d:Desk,side:Side){
  return side==='shape'?d.shape!==undefined:d.turn!==undefined&&d.ink!==undefined
}

// A choice only withdraws its own side's confirmation. Serializing updates in
// React keeps two fingers (or a finger and controller) from losing a tap.
function change(d:Desk,move:Move,length:number):Desk{
  const {line,editing,history=[]}=d
  if(move.type==='undo'){
    if(editing)return {line,history,...editing.resume}
    return {line:history.at(-1)??line.slice(0,-3),history:history.slice(0,-1)}
  }
  if(move.type==='edit'){
    const code=stamps(line)[move.index]
    if(!code||editing?.slot===move.index)return d
    // Hold on to a partially composed stamp while fixing an earlier one.
    const {shape,turn,ink,ready}=d
    const resume=editing?.resume??{shape,turn,ink,ready}
    return {line,history,editing:{slot:move.index,resume},
      shape:Number(code[0]),turn:Number(code[1]),ink:Number(code[2])}
  }
  if(!editing&&line.length>=length)return d
  if(move.type==='confirm'){
    if(!complete(d,move.side))return d
    if(!d.ready||d.ready===move.side)return {...d,ready:d.ready?undefined:move.side}
    const start=editing?editing.slot*3:line.length
    const updated=line.slice(0,start)+d.shape+d.turn+d.ink+line.slice(start+3)
    return {line:updated,history:updated===line?history:[...history.slice(-5),line],...editing?.resume}
  }
  const field=move.type==='cycle'?'ink':move.type
  const side=field==='shape'?'shape':'ink'
  const next=move.type==='cycle'?((d.ink??-1)+1)%inks.length:move.index
  if(d[field]===next)return d
  return {...d,[field]:next,ready:d.ready===side?undefined:d.ready}
}

function Strip({pattern,line,preview,check=false,active,label,edit}:{
  pattern:string;line:string;preview?:Desk;check?:boolean;active?:number;label:string;edit?:(slot:number)=>void
}){
  const printed=validPrint(pattern,line)?stamps(line):[]
  return <div className="stamp-strip" role="group" aria-label={label}>
    {stamps(pattern).map((target,i)=>{
      const current=!!preview&&i===(preview.editing?.slot??printed.length)
      const code=current?undefined:printed[i]
      const editable=!!edit&&!!printed[i]
      const Tile=editable?'button':'div'
      const shape=code?Number(code[0]):current?preview.shape:undefined
      const turn=code?Number(code[1]):current?preview.turn:undefined
      const ink=code?Number(code[2]):current?preview.ink:undefined
      const match=target===code
      const description=[ink!=null&&inks[ink].name,shape!=null&&forms[shape],turn!=null&&directions[turn]].filter(Boolean).join(' ')
      return <Tile key={i} role={editable?undefined:'img'} type={editable?'button':undefined}
        aria-label={editable?`Edit stamp ${i+1}, ${description}`:`${i+1}. ${description||'Blank'}${check?match?', correct':', missed':''}`}
        onClick={editable?()=>edit(i):undefined} aria-pressed={editable?current:undefined}
        aria-current={active===i?'step':undefined}
        className={'stamp-tile'+(current?' current':'')+(code?' filled':'')+(check?match?' hit':' miss':'')}
        style={{color:ink!=null?inks[ink].color:undefined}}>
        {shape!=null?<Mark shape={shape} turn={turn}/>:<span className="stamp-slot">{i+1}</span>}
        <span className="stamp-key">
          {turn!=null&&<Arrow turn={turn}/>}
          {ink!=null&&<Dots ink={ink}/>}
        </span>
        {check&&<span className="stamp-verdict">{match?<Check/>:<X/>}</span>}
      </Tile>
    })}
  </div>
}

function Target({room}:{room:Room}){
  const pattern=room.pattern!
  const roles=room.round%2?['Shape','Ink & direction']:['Ink & direction','Shape']
  return <section className="stamp-target">
    <h1>Match these stamps</h1>
    <Strip pattern={pattern} line={pattern} label="Target"/>
    <div className="stamp-roles">{roles.map((role,i)=><span key={role}>
      <b>{i?'Right':'Left'}</b> {role}
    </span>)}</div>
    <p>{room.round>1?'Swap jobs this round. ':'Share one phone or play solo. '}Tap both Ready buttons to print each stamp.</p>
  </section>
}

function PrintNotes({room,pattern,line,gain}:{room:Room;pattern:string;line:string;gain:number}){
  if(!line)return <p>Choose shape, ink and arrow. Tap both Ready buttons to print a stamp.</p>
  const printed=stamps(line)
  const notes=printed.flatMap((stamp,i)=>{
    const target=pattern.slice(i*3,i*3+3)
    const missing=[
      target[0]!==stamp[0]&&forms[Number(target[0])],
      target[1]!==stamp[1]&&directions[Number(target[1])].toLowerCase()+' arrow',
      target[2]!==stamp[2]&&inks[Number(target[2])].name.toLowerCase()+' ink',
    ].filter(Boolean)
    return missing.length?['Stamp '+(i+1)+' needed '+missing.join(', ')+'.']:[]
  })
  const blank=pattern.length/3-printed.length
  if(blank)notes.push(blank===1?'One stamp was left blank.':blank+' stamps were left blank.')
  if(!notes.length){
    const earned=printed.length*200
    const bonus=gain-earned
    return <p>{earned} points for matches{bonus>0?' + '+bonus+(room.accuracyOnly?' for a perfect row':' for speed'):'.'}</p>
  }
  return <div className="stamp-notes">
    <p>{notes[0]}</p>
    {notes.length>1&&<details>
      <summary>Review the rest ({notes.length-1})</summary>
      {notes.slice(1).map(text=><p key={text}>{text}</p>)}
    </details>}
  </div>
}

function Results({room}:{room:Room}){
  const pattern=room.pattern!
  const host=room.me==='host'
  const players=room.players.filter(p=>host||p.id===room.me).sort((a,b)=>b.gain-a.gain)
  const lineFor=(id:string)=>String(room.answers?.[id]??(room.me===id?room.answer:'')??'')
  const perfect=players.filter(p=>lineFor(p.id)===pattern).length
  const {visible,pages,index}=useDisplayPages(room,players,room.tvDistance?4:6,3900)
  const title=host?(perfect===0?'The target':perfect===1?'One perfect row':perfect+' perfect rows'):
    perfect?'Perfect row!':lineFor(room.me)?'Compare your stamps':'No stamps printed'
  return <section className="stamp-results">
    <h1>{title}{pages>1&&<span className="stamp-page">Rows · {index+1} / {pages}</span>}</h1>
    <Strip pattern={pattern} line={pattern} label="Target"/>
    <div className="stamp-scores">{visible.map(p=>{
      const line=lineFor(p.id)
      return <div key={p.id}>
        {host&&<Face player={p} small/>}
        <Strip pattern={pattern} line={line} check label={host?p.name+'’s row':'Your row'}/>
        <strong>{pressMatches(pattern,line)} / {pattern.length/3}</strong>
      </div>
    })}</div>
    {host?<p>200 points per match. {room.accuracyOnly?'A perfect row earns 500 more.':'A perfect row earns up to 500 more for speed.'}</p>:
      <PrintNotes room={room} line={lineFor(room.me)} pattern={pattern} gain={players[0]?.gain??0}/>}
  </section>
}

// Multi-touch browsers may synthesize a click only for the first finger.
// Accept each touch release inside its own button and suppress its later click.
function Key({label,selected,disabled,children,run,className}:{
  label:string;selected?:boolean;disabled?:boolean;children:ReactNode;run:()=>void;className?:string
}){
  const touch=useRef(-Infinity)
  return <button type="button" className={className} disabled={disabled} aria-label={label}
    aria-pressed={selected} title={label}
    onPointerUp={event=>{
      if(event.pointerType!=='touch'||disabled)return
      touch.current=performance.now()
      const box=event.currentTarget.getBoundingClientRect()
      if(event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom)run()
    }}
    onClick={event=>{if(event.detail===0||performance.now()-touch.current>500)run()}}>
    {children}
  </button>
}

function Panel({side,desk,move,locked}:{side:Side;desk:Desk;move:(m:Move)=>void;locked:boolean}){
  const shape=side==='shape'
  const ready=desk.ready===side
  const title=shape?'Shape':'Ink & direction'
  return <div className={'stamp-panel '+(shape?'stamp-forms':'stamp-inks')} role="group" aria-label={title}>
    <h2>{title}</h2>
    {shape?<div className="stamp-choices">
      {forms.map((name,i)=><Key key={name} label={name} selected={desk.shape===i} disabled={locked}
        run={()=>move({type:'shape',index:i})}><Mark shape={i}/></Key>)}
    </div>:<div className="stamp-mix">
      <div className="stamp-colors">{inks.map(({name,color},i)=><Key key={name} label={name+' ink, '+(i+1)+(i?' dots':' dot')}
        selected={desk.ink===i} disabled={locked} run={()=>move({type:'ink',index:i})}>
        <span style={{backgroundColor:color}}><Dots ink={i}/></span>
      </Key>)}</div>
      <div className="stamp-turns">{directions.map((name,i)=><Key key={name} label={'Face '+name.toLowerCase()}
        selected={desk.turn===i} disabled={locked} run={()=>move({type:'turn',index:i})}><Arrow turn={i}/></Key>)}</div>
    </div>}
    <Key label={title+' ready'} className="stamp-ready" selected={ready}
      disabled={locked||!complete(desk,side)} run={()=>move({type:'confirm',side})}>
      <Check/>Ready
    </Key>
  </div>
}

function usePad(active:boolean,flipped:boolean,move:(m:Move)=>void,send:()=>void){
  const [present,setPresent]=useState(false)
  const handlers=useRef({move,send})
  handlers.current={move,send}
  useEffect(()=>{
    if(!active||!navigator.getGamepads)return
    let frame=0
    let down:boolean[]|undefined
    function poll(){
      frame=0
      let pad:Gamepad|null|undefined
      try{pad=Array.from(navigator.getGamepads()).find(p=>p?.connected&&p.mapping==='standard')}catch{return}
      if(!pad){setPresent(false);down=undefined;return}
      frame=requestAnimationFrame(poll)
      const buttons=pad.buttons.map(b=>b.pressed)
      if(!down)setPresent(true)
      if(down&&!document.hidden&&!document.querySelector('dialog[open]')){
        const hit=(i:number)=>buttons[i]&&!down![i]
        const {move,send}=handlers.current
        const shapes=[2,3,0,1],turns=[12,15,13,14]
        shapes.forEach((b,index)=>{if(hit(b))move({type:'shape',index})})
        turns.forEach((b,index)=>{if(hit(b))move({type:'turn',index})})
        if(hit(6)||hit(7))move({type:'cycle'})
        if(hit(4))move({type:'confirm',side:flipped?'ink':'shape'})
        if(hit(5))move({type:'confirm',side:flipped?'shape':'ink'})
        if(hit(8))move({type:'undo'})
        if(hit(9))send()
      }
      down=buttons
    }
    const connect=()=>{if(!frame)poll()}
    window.addEventListener('gamepadconnected',connect)
    connect()
    return ()=>{
      cancelAnimationFrame(frame)
      window.removeEventListener('gamepadconnected',connect)
    }
  },[active,flipped])
  return present
}

function nextMove(desk:Desk){
  const missing=[
    desk.shape===undefined&&'shape',
    desk.ink===undefined&&'ink',
    desk.turn===undefined&&'arrow',
  ].filter(Boolean)
  if(missing.length===3)return 'Pick shape, ink & arrow'
  if(missing.length)return 'Pick '+missing.join(' & ')
  return desk.ready==='shape'?'Tap Ready for ink':desk.ready==='ink'?'Tap Ready for shape':'Tap both Ready buttons'
}

function Console({room,action,busy}:Props){
  const pattern=room.pattern!
  const [stored,save]=useDraft(room)
  const [desk,setDesk]=useState<Desk>(()=>({line:validPrint(pattern,stored)?stored:''}))
  const submitted=typeof room.answer==='string'
  const line=submitted?String(room.answer):desk.line
  const editing=!submitted&&!!desk.editing
  const full=!editing&&line.length===pattern.length
  const flipped=room.round%2===0
  const blocked=busy||submitted||!!room.pausedMs
  const previous=useRef(desk.line)
  useEffect(()=>{
    if(desk.line!==previous.current&&desk.line.length>=previous.current.length)play('ready')
    previous.current=desk.line
    save(desk.line)
  },[desk.line,save])
  function move(m:Move){
    if(!blocked)setDesk(d=>change(d,m,pattern.length))
  }
  function send(){
    if(!blocked&&line)action({type:'answer',round:room.round,value:line})
  }
  const pad=usePad(!room.practice&&!submitted&&!room.pausedMs,flipped,move,()=>{if(full)send()})
  const last=useRef(send)
  last.current=send
  useEffect(()=>{
    if(room.practice||room.pausedMs||submitted)return
    const timeout=window.setTimeout(()=>last.current(),Math.max(0,remaining(room)-1150))
    return ()=>window.clearTimeout(timeout)
  },[room.endAt,room.pausedMs,room.practice,submitted])
  const sides:Side[]=flipped?['ink','shape']:['shape','ink']
  const next=full||submitted?undefined:desk.editing?.slot??line.length/3
  return <section className={'stamp-console'+(submitted?' submitted':'')}>
    <div className="stamp-layout">
      <div className="stamp-board">
        <div className="stamp-line-title"><span>{next==null?'Target':(editing?'Edit stamp ':'Copy stamp ')+(next+1)}</span>
          <span aria-live="polite">{full&&!submitted?'Tap a stamp to edit':line.length/3+' / '+pattern.length/3+' printed'}</span>
        </div>
        <Strip pattern={pattern} line={pattern} active={next} label="Target"/>
        <Strip pattern={pattern} line={line} preview={!submitted&&!full?desk:undefined} label="Your row"
          edit={blocked?undefined:index=>move({type:'edit',index})}/>
        <div className="stamp-status">
          {submitted?<strong><Check/>Row locked in</strong>:<>
            <button className="secondary" disabled={!line||busy} onClick={()=>move({type:'undo'})}>
              {editing?<><X/>Cancel</>:<><Undo2/>Undo</>}
            </button>
            {full?<button className="primary" disabled={busy} onClick={send}>Lock in<Send/></button>:
              <span role="status">{nextMove(desk)}</span>}
          </>}
        </div>
      </div>
      {!submitted&&sides.map(side=><Panel key={side} side={side} desk={desk} move={move} locked={blocked||full}/>)}
    </div>
    {pad&&!submitted&&<p className="stamp-pad-help"><Gamepad2/>Face buttons pick the shape. D-pad aims, triggers change ink.
      Use both bumpers to print, Back to undo and Start to lock in.</p>}
  </section>
}

export default function Press(props:Props){
  if(props.room.phase==='reveal')return <Results room={props.room}/>
  if(props.room.me==='host')return <Target room={props.room}/>
  return <Console {...props}/>
}
