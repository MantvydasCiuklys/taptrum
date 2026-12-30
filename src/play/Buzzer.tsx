import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ArrowRight,Check,CheckCircle2,ChartNoAxesColumn,LockKeyhole,Mic2,Minus,Plus,Radio,SkipForward,Undo2,WifiOff,X,Zap} from 'lucide-react'
import Avatar from '../Avatar'
import {Modal,ModalTitle} from '../Dialog'
import {Face,type Props} from '../players'
import type {Room} from '../protocol'
import {nudge} from '../haptics'
import './buzzer.css'

function floor(room:Room){
  const board=room.buzzer!
  const host=room.me==='host'
  const referee=host||(!room.practice&&room.me===room.remote)
  const closed=room.phase==='reveal'||board.state==='closed'
  const ready=!closed&&board.state==='ready'
  const open=!closed&&!ready
  const pending=board.entries.filter(entry=>!entry.result)
  const front=open?pending[0]?.id:undefined
  const correct=board.entries.find(entry=>entry.result==='correct')?.id
  const self=board.entries.find(entry=>entry.id===room.me)
  const speaker=room.players.find(player=>player.id===(closed?correct:front))
  return {host,referee,closed,ready,open,front,correct,self,speaker,pending}
}

function Status({room}:Pick<Props,'room'>){
  const {host,referee,ready,closed,correct,front,speaker,self,pending}=floor(room)
  const waiting=pending.findIndex(entry=>entry.id===room.me)
  const win=correct===room.me
  const speaking=front===room.me
  const name=speaker?.name??'Guest'
  const judge=referee&&!room.display
  const title=ready?judge?'Ask your question':'Get ready':
    closed?correct?(win?'You':name)+' got it!':'Question closed':
    speaking?'Your turn':front?name+(room.practice&&name==='You'?' answer':' answers'):
    host?'Waiting for a buzz':'Buzzers open'
  let hint
  if(ready)hint=judge?'Ask out loud, then open the buzzers.':'Listen for the question. Your buzzer will light up.'
  else if(closed)hint=correct?'One point for the correct answer.':'No point awarded for this question.'
  else if(referee&&speaker&&!speaker.connected)hint=judge?
    'Their phone is offline. Hear their answer or tap Pass.':'Their phone is offline. They can answer out loud.'
  else if(speaking)hint='Say your answer out loud.'
  else if(self?.result==='pass')hint='Passed this time. Listen for the next question.'
  else if(waiting>0)hint=waiting===1?'You’re next in line.':waiting+' people ahead of you.'
  else if(host&&!front)hint='Buzz in on your phone to answer out loud.'
  else if(judge&&front)hint='Judge the answer. Others can still buzz in.'
  else hint=front?'You can still buzz in to join the line.':'Tap once to get in line.'
  return <header className="buzz-heading" role="status" aria-atomic="true">
    {host&&<span className="buzz-state">
      {ready||closed?<LockKeyhole/>:<Radio/>}
      {ready?'Buzzers locked':closed?'Buzzers closed':'Buzzers open'}
    </span>}
    <h1>{speaker&&<Avatar index={speaker.avatar} size={54}/>}{title}</h1>
    <p>{hint}</p>
  </header>
}

function Pad({room,action,busy}:Props){
  const {open,ready,correct,self,front}=floor(room)
  const {number,entries}=room.buzzer!
  const canBuzz=open&&!self
  const live=canBuzz&&!busy
  const won=correct===room.me
  const speaking=front===room.me
  const passed=self?.result==='pass'
  const queued=useRef<number|undefined>(undefined)
  useEffect(()=>{
    if(speaking&&queued.current===number)nudge(35)
    queued.current=open&&!!self&&!passed&&!speaking?number:undefined
  },[number,open,self,passed,speaking])
  const label=canBuzz?'Buzz':ready?'Wait':won?'+1':!open?'Closed':
    speaking?'Answer':passed?'Passed':'#'+(entries.findIndex(e=>e.id===room.me)+1)
  const Icon=canBuzz?Zap:speaking?Mic2:won?CheckCircle2:passed?SkipForward:open?Check:LockKeyhole
  function buzz(){
    if(live)action({type:'buzz',number,op:'buzz'},ack=>{if(ack.ok)nudge(22)})
  }
  return <div className={'buzz-pad'+(canBuzz?' live':won?' won':speaking?' speaking':'')}>
    <button disabled={!live} aria-label={canBuzz?'Buzz in':label}
      onContextMenu={event=>event.preventDefault()}
      onPointerDown={event=>{
        if(event.isPrimary&&event.button===0)buzz()
      }}
      onKeyDown={event=>{
        if(event.key===' '||event.key==='Enter'){
          event.preventDefault()
          if(!event.repeat)buzz()
        }
      }}
      onClick={event=>{if(event.detail===0)buzz()}}>
      <Icon aria-hidden="true"/>{label}
    </button>
  </div>
}

function Undo({room,busy,action}:Props){
  const {number,revision,undo}=room.buzzer!
  if(!undo)return null
  return <button className="buzz-undo" disabled={busy||room.practice}
    onClick={()=>action({type:'buzz',number,revision,op:'undo'})}>
    <Undo2/>Undo <span>· {undo}</span>
  </button>
}

function Referee(props:Props){
  const {room,busy,action}=props
  const {ready,closed,front}=floor(room)
  const {number,revision}=room.buzzer!
  const disabled=busy||!!room.practice
  const base={type:'buzz' as const,number,revision}
  if(room.phase!=='play')return null
  return <div className="buzz-ref" role="group" aria-label="Referee controls">
    {ready?<button className="primary" key="open" disabled={disabled}
      onClick={()=>action({...base,op:'open'})}><Radio/>Open buzzers</button>:
    closed?<button className="primary" key="next" disabled={disabled}
      onClick={()=>action({...base,op:'next'})}>Next question<ArrowRight/></button>:<>
      {front&&<div className="buzz-judge" key={front}>
        <button className="primary" disabled={disabled} onClick={()=>action({...base,op:'correct',id:front})}>
          <Check/>Correct +1
        </button>
        <button className="secondary" disabled={disabled} onClick={()=>action({...base,op:'pass',id:front})}>
          <SkipForward/>Pass
        </button>
      </div>}
      <button className={front?'text-button buzz-close':'secondary'} disabled={disabled}
        onClick={()=>action({...base,op:'close'})}><X/>Close question</button>
    </>}
    <Undo {...props}/>
  </div>
}

function Scores(props:Props&{close:()=>void}){
  const {room,action,busy,close}=props
  const {referee}=floor(room)
  const {number,revision}=room.buzzer!
  const seated=room.players.filter(p=>!p.left&&!p.resting)
  function adjust(id:string,delta:1|-1){
    if(referee&&!busy&&!room.practice)action({type:'buzz',op:'adjust',number,revision,id,delta})
  }
  return <Modal close={close} className="buzz-scores">
    <ModalTitle>Live scores</ModalTitle>
    {referee&&<p>Add or remove a point at any time.</p>}
    <ul>{seated.map(player=>
      <li key={player.id}>
        <Face player={player} small/>
        {referee&&<button className="secondary" aria-label={'Remove a point from '+player.name}
          disabled={busy||!player.score} onClick={()=>adjust(player.id,-1)}><Minus/></button>}
        <strong aria-live="polite">{player.score.toLocaleString()}</strong>
        {referee&&<button className="secondary" aria-label={'Add a point to '+player.name}
          disabled={busy} onClick={()=>adjust(player.id,1)}><Plus/></button>}
      </li>
    )}</ul>
    <footer>{referee&&<Undo {...props}/>}<button className="primary" onClick={close}>Done</button></footer>
  </Modal>
}

function Order(props:Props){
  const {room}=props
  const [scores,show]=useState(false)
  const {entries}=room.buzzer!
  const {front,correct,referee,ready,closed,host}=floor(room)
  const connected=room.players.filter(p=>p.connected&&!p.left&&!p.resting)
  const list=useRef<HTMLOListElement>(null)
  useLayoutEffect(()=>{
    const box=list.current
    const current=box?.querySelector<HTMLElement>('.answering,.correct')
    if(!box||!current||box.clientHeight>=box.scrollHeight)return
    // Follow the speaker without scrolling the buzzer off the phone.
    const end=current.offsetTop+current.offsetHeight
    if(box.scrollTop>current.offsetTop)box.scrollTop=current.offsetTop
    else if(end>box.scrollTop+box.clientHeight)box.scrollTop=end-box.clientHeight
  },[front,correct])
  return <section className="buzz-order">
    <header>
      <h2>Buzz order <span>{entries.length}</span></h2>
      <button className="secondary" disabled={room.practice} onClick={()=>show(true)}>
        <ChartNoAxesColumn/>{referee?'Adjust scores':'Scores'}
      </button>
    </header>
    {entries.length?<ol ref={list} aria-label="Buzzes in the order received">
      {entries.map(({id,result},i)=>{
        const player=room.players.find(p=>p.id===id)
        if(!player)return null
        const current=front===id
        const mine=room.me===id
        return <li key={id} className={result??(current?'answering':'')}>
          <span className="buzz-position">{i+1}</span>
          <Avatar index={player.avatar} size={33}/>
          <strong title={player.name}>{mine?'You':player.name}</strong>
          {!player.connected&&<WifiOff aria-label="Offline"/>}
          {result==='correct'?<b>+1</b>:result==='pass'?<SkipForward aria-label="Passed"/>:
            current?<Mic2 aria-label="Answering"/>:null}
        </li>
      })}
    </ol>:<div className="buzz-empty">
      {host&&<div>{connected.map(p=><Avatar key={p.id} index={p.avatar} size={44}/>)}</div>}
      <p>{closed?'No buzzes this question.':ready?'Buzzes will appear here in order.':'First buzz gets the floor.'}</p>
      {host&&<span>{connected.length} {connected.length===1?'player':'players'} connected</span>}
    </div>}
    {scores&&<Scores {...props} close={()=>show(false)}/>}
  </section>
}

export default function Buzzer(props:Props){
  const {room}=props
  const {host,referee,closed,ready,correct}=floor(room)
  const state=ready?'ready':!closed?'open':correct?'correct':'closed'
  return <section className={'buzz-floor '+state+(host?' on-tv':referee?' remote-ref':'')}>
    <div className="buzz-layout">
      <div className="buzz-console">
        <Status room={room}/>
        {!host&&room.phase==='play'&&<Pad {...props}/>}
        {referee&&<Referee {...props}/>}
      </div>
      <Order {...props}/>
    </div>
  </section>
}
