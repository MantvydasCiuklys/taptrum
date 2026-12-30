import {useEffect,useRef,useState} from 'react'
import {Check,Copy,EyeOff,Feather,LockKeyhole,Send} from 'lucide-react'
import {bare,circuits,storyEntry,wordLimit} from '../../shared/story.mjs'
import type {Room} from '../protocol'
import type {Props} from '../players'
import {play} from '../sound'
import {storyTurn,useDraft} from './useDraft'
import {useDisplayPages} from './useDisplayPages'
import './one-word.css'

const nameOf=(room:Room,id:string)=>room.players.find(p=>p.id===id)?.name??'Guest'

type Notes={marks:number[];toggle:(index:number)=>void}

function Transcript({room,notes}:{room:Room;notes?:Notes}){
  const {words,report,hand}=room.story!
  const list=useRef<HTMLDivElement>(null)
  const live=room.stage==='compose'
  const author=hand?.author
  useEffect(()=>{
    const node=list.current
    if(!node)return
    if(live)node.scrollTop=node.scrollHeight
    // In a large room the assigned writer’s first word can be several
    // lines down. Reveal it without scrolling the page past the choices.
    else if(author){
      const first=node.querySelector('mark')?.getBoundingClientRect()
      if(first)node.scrollTop+=first.top-node.getBoundingClientRect().top-(node.clientHeight-first.height)/2
    }
  },[words.length,live,author])
  return <div className="story-page" ref={list} tabIndex={0} role="log" aria-label={report?'Finished story':'Story so far'}>
    {room.prompt}
    {words.map(({text,id},i)=>{
      const secret=report?.some(line=>line.author===id&&line.target===bare(text))
      if(notes&&id!==room.me)return <span key={i}> <button type="button" className="story-suspect"
        aria-label={'Mark “'+text+'” by '+nameOf(room,id)} aria-pressed={notes.marks.includes(i)}
        title={nameOf(room,id)} onClick={()=>notes.toggle(i)}>{text}</button></span>
      return <span key={i} title={nameOf(room,id)}> {secret||hand?.author===id?<mark>{text}</mark>:text}</span>
    })}
    {live&&<i aria-hidden="true"/>}
  </div>
}

function AddWord({room,busy,action,ahead}:Props&{ahead:number}){
  const [draft,setDraft]=useDraft(room)
  const text=storyEntry(draft)
  const {target,words,writer}=room.story!
  const mine=writer===room.me
  const played=words.some(w=>w.id===room.me&&bare(w.text)===target)
  useEffect(()=>{
    if(mine&&!room.practice)play('ready')
  },[mine,room.practice])
  return <form className="story-add" onSubmit={event=>{
    event.preventDefault()
    if(mine&&text&&!busy)action({type:'answer',value:text,round:room.round})
  }}>
    <label htmlFor="next-word">{mine?'Your turn. Send one word.':ahead<=1?'You’re next. Draft a word now.':
      'Draft now · '+ahead+' turns away'}</label>
    <div><input id="next-word" autoComplete="off" autoCorrect="off" autoCapitalize="none" maxLength={wordLimit}
      enterKeyHint={mine?'send':'done'} aria-invalid={!!draft.trim()&&!text}
      placeholder="Next word" value={draft} onChange={event=>setDraft(event.currentTarget.value)}/>
      <button className="primary" aria-label={mine?'Add word':'Wait for your turn'} title={mine?'Add word':'Wait for your turn'} disabled={!mine||!text||busy}>
        {mine?<Send/>:<LockKeyhole/>}
      </button>
    </div>
    {!!draft.trim()&&!text&&<p role="status">Use one word. You can end it with punctuation.</p>}
    {played?<span className="story-safe"><Check/>You slipped in “{target}”.</span>:
      <button type="button" className="story-secret" onClick={()=>setDraft(target!)}>
        <LockKeyhole/>Use “{target}”
      </button>}
  </form>
}

function Compose(props:Props&{notes:Notes}){
  const {room}=props
  const {order,step,writer,target,words}=room.story!
  const mine=writer===room.me
  const turn=storyTurn(room)
  const remaining=order.length*circuits-step-1
  const line=Array.from({length:Math.min(order.length,remaining)},(_,i)=>order[(step+i+1)%order.length])
    .filter(id=>room.players.some(p=>p.id===id&&p.connected&&!p.left))
  const upcoming=line[0]
  const done=words.some(w=>w.id===room.me&&bare(w.text)===target)
  const canMark=!room.practice&&!mine&&!!target&&words.some(w=>w.id!==room.me)
  const last=words[props.notes.marks.at(-1)??-1]
  return <>
    <span className="story-label"><Feather/>Pass {Math.floor(step/order.length)+1} of {circuits} · Word {step%order.length+1}/{order.length}</span>
    <h1 aria-live="polite">{mine?'It’s your word':nameOf(room,writer!)+' is writing'}</h1>
    <Transcript room={room} notes={canMark?props.notes:undefined}/>
    {canMark&&<p className="story-notes">
      <span role="status">{last?'Marked privately':'For fun, tap suspected secrets. Marks stay private.'}</span>
      {last&&<> · “{last.text}” by {nameOf(room,last.id)} · One per writer</>}
    </p>}
    {turn!==undefined&&target?<AddWord key={turn} {...props} ahead={line.indexOf(room.me)+1}/>:<>
      {target&&<p className={'story-mission'+(done?' done':'')}>
        {done?<Check/>:<LockKeyhole/>}{done?'You used “'+target+'”':'You left “'+target+'” out'}
      </p>}
      <p className="story-next">{upcoming?'Read it aloud · '+nameOf(room,upcoming)+' is next':'Last word, then find the secrets.'}</p>
    </>}
  </>
}

function Detect({room,action,busy,marks}:Props&{marks:number[]}){
  const {hand,words}=room.story!
  const locked=room.answer!==undefined
  const last=hand?.choices.length
  const note=marks.map(i=>words[i]).find(w=>w?.id===hand?.author)
  return <>
    <span className="story-label"><EyeOff/>Find the secret</span>
    <h1>{hand?'Which word was '+nameOf(room,hand.author)+' hiding?':'Can you spot the secret words?'}</h1>
    <Transcript room={room}/>
    {hand?<><div className="story-picks">
      {[...hand.choices,'None of these'].map((word,i)=><button key={i} className={word.split(' ').some(part=>part.length>=14)?'long':''}
        aria-pressed={i===room.answer} disabled={busy||locked}
        onClick={()=>action({type:'answer',round:room.round,value:i})}>
        {i===room.answer&&<Check/>}{word}
      </button>)}
    </div>
    <p className="story-next" role="status">{locked?'Guess locked. Waiting for the room.':
      note?'You marked “'+note.text+'”. Tap your guess to lock it in.':
      last===1?'Only one word made it in. Was it the secret?':'Their words are underlined. The secret might be missing.'}</p></>:
      <p className="story-next">{room.me==='host'?'Pick a word on your phone. The writer may have left it out.':'Watch for the rest of the guesses.'}</p>}
  </>
}

function Report({room,marks}:{room:Room;marks:number[]}){
  const {words,report=[]}=room.story!
  const [copy,setCopy]=useState<'ready'|'copied'|'select'>('ready')
  const played=report.filter(line=>line.played)
  const read=report.find(line=>line.readers.some(reader=>reader.id===room.me))
  const guess=read?.readers.find(reader=>reader.id===room.me)
  const own=report.find(line=>line.author===room.me)
  const spotted=marks.filter(i=>report.some(line=>line.author===words[i]?.id&&line.target===bare(words[i].text)))
  const names=room.me==='host'?report:[...report].sort((a,b)=>Number(b===own)-Number(a===own)||Number(b===read)-Number(a===read))
  const {visible,index,pages}=useDisplayPages(room,names,4,3900)
  const limit=room.me==='host'?visible.length:4
  const rows=(list:typeof report)=><div className="story-report">
    {list.map(({author,target,played,hidden,readers})=><div key={author} className={played?'played':''}>
      <span>{author===room.me?'You':nameOf(room,author)}</span>
      <strong>{target}</strong>
      <small>{!played?'Left out':hidden?'Got away with it':!readers.length?'No guesses':
        author===room.me?'Caught by '+readers.filter(r=>r.hit).map(r=>nameOf(room,r.id)).join(' · '):'Caught'}</small>
    </div>)}
  </div>
  const text=[room.prompt,...words.map(w=>w.text)].join(' ')
  return <>
    <span className="story-label"><Feather/>The finished story{pages>1&&' · Secrets '+(index+1)+' / '+pages}</span>
    <h1>{played.length} of {report.length} secrets made it in</h1>
    <Transcript room={room}/>
    {guess&&<p className="story-next">{guess.hit?'You called it!':'You guessed '+(guess.pick?'“'+guess.pick+'”':'none')+'.'} {nameOf(room,read!.author)} {read!.played?'used':'left out'} “{read!.target}”.</p>}
    {!!marks.length&&<p className="story-notes">Your private marks · {spotted.length} of {marks.length} correct</p>}
    {rows(visible.slice(0,limit))}
    {visible.length>limit&&<details><summary>More secrets</summary>{rows(visible.slice(limit))}</details>}
    {!room.display&&!room.practice&&!!words.length&&<button className="story-copy" onClick={async event=>{
      const page=event.currentTarget.closest('.one-story')?.querySelector('.story-page')
      try{await navigator.clipboard.writeText(text);setCopy('copied')}catch{
        if(page)window.getSelection()?.selectAllChildren(page)
        setCopy('select')
      }
    }} aria-live="polite">{copy==='copied'?<><Check/>Story copied</>:<><Copy/>{copy==='select'?'Selected · use Copy':'Copy story'}</>}</button>}
  </>
}

export default function OneWordStory(props:Props){
  const {room}=props
  const [marks,mark]=useState<number[]>([])
  function toggle(index:number){
    const {words}=room.story!
    mark(saved=>saved.includes(index)?saved.filter(i=>i!==index):
      [...saved.filter(i=>words[i]?.id!==words[index].id),index])
  }
  return <section className="one-story">
    {room.phase==='reveal'?<Report room={room} marks={marks}/>:room.stage==='compose'?
      <Compose {...props} notes={{marks,toggle}}/>:<Detect {...props} marks={marks}/>}
  </section>
}
