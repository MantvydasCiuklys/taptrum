import {useEffect,useRef,useState} from 'react'
import {Camera,CheckCircle2,ChevronLeft,ChevronRight,Crown,EyeOff,Images,LockKeyhole,Send,Tv,Users,X} from 'lucide-react'
import type {Socket} from 'socket.io-client'
import {Modal,ModalTitle} from '../Dialog'
import {Face,type Props} from '../players'
import {Prompt,Hint} from './controls'
import {Responses} from './Responses'
import {useScreenCue} from './useScreenCue'
import PhotoCover from './PhotoCover'
import './photo.css'

const jpegPrefix='data:image/jpeg;base64,'
type LiveProps=Props & {socket?:Socket}

// Some canvas encoders add their own EXIF block. Discard these extra
// headers before previewing. Keep JFIF, ICC and Adobe color information.
function canvasJPEG(url:string){
  const data=atob(url.slice(jpegPrefix.length))
  const chunks:string[]=[]
  let start=0
  for(let i=2;i<data.length-2;){
    if(data.charCodeAt(i)!==0xff)break
    const marker=data.charCodeAt(i+1)
    if(marker===0xda)break // Encoded image begins here.
    const size=data.charCodeAt(i+2)*256+data.charCodeAt(i+3)
    if(size<2||i+2+size>data.length)break
    if(marker===0xfe||(marker>=0xe1&&marker<=0xef&&marker!==0xe2&&marker!==0xee)){
      chunks.push(data.slice(start,i))
      start=i+2+size
    }
    i+=2+size
  }
  if(!chunks.length)return url
  chunks.push(data.slice(start))
  return jpegPrefix+btoa(chunks.join(''))
}

// Repaint the selected pixels on this device. The preview and submission
// use the identical JPEG. The original, filename and EXIF never leave here.
async function preparePhoto(file:File){
  if(file.size>32*1024*1024)throw Error('Choose a photo under 32 MB.')
  if(file.type&&!/^image\/(jpeg|png|webp|heic|heif|avif|gif)$/i.test(file.type))throw Error('Choose a photo in a supported format, like JPEG or PNG.')
  const source=URL.createObjectURL(file)
  const image=new Image()
  try{
    image.src=source
    try{await image.decode()}catch{throw Error('This browser couldn’t read the photo. Try a JPEG or PNG.')}
    return preparePreview(image)
  }finally{URL.revokeObjectURL(source)}
}

function preparePreview(image:HTMLImageElement|HTMLCanvasElement){
  const w=image.width,h=image.height
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  if(!ctx)throw Error('Couldn’t prepare this photo. Try another or pass.')
  for(const side of [768,576,432,320,240]){
    const scale=Math.min(1,side/Math.max(w,h))
    canvas.width=Math.round(w*scale)
    canvas.height=Math.round(h*scale)
    if(Math.min(canvas.width,canvas.height)<8)break
    ctx.fillStyle='#161619'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    for(const quality of [.84,.65,.48]){
      const preview=canvas.toDataURL('image/jpeg',quality)
      if(preview.startsWith(jpegPrefix)&&preview.length<=60000)return canvasJPEG(preview)
    }
  }
  throw Error('Try a less panoramic photo or a smaller image.')
}

function PickPhoto({room,action,busy}:Props){
  const [preview,setPreview]=useState('')
  const [cover,edit]=useState(false)
  const [error,warn]=useState('')
  const [reading,load]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  const samples=room.photo?.samples
  const send=(value:string)=>action({type:'answer',stage:'write',round:room.round,value})
  const blocked=busy||reading
  async function pick(file:File){
    load(true)
    warn('')
    setPreview('')
    try{setPreview(await preparePhoto(file))}
    catch(error){warn(error instanceof Error?error.message:'Try another photo.')}
    finally{load(false)}
  }
  return <section className="photo-pick">
    {preview?<div className="photo-preview">
      <span><LockKeyhole/>Private preview</span>
      <button className="cover-start" aria-label="Cover details" disabled={blocked} onClick={()=>edit(true)}><EyeOff/>Cover</button>
      <button className="icon" aria-label="Remove photo" disabled={blocked} onClick={()=>setPreview('')}><X/></button>
      <img src={preview} alt="Your selected photo"/>
    </div>:<div className="photo-intro">
      <Camera/>
      <p>{room.practice?'Try a sample image. Your photos stay private.':'Choose one photo you have permission to share. You’ll see a preview first.'}</p>
    </div>}
    {error&&<p role="alert" className="form-error">{error}</p>}
    {preview&&<p className="photo-consent">{room.practice?'This sample stays in practice.':'Everyone in the room will see this photo on their phones and the TV. Your name appears after voting.'}</p>}
    {preview&&<button className="primary" disabled={blocked} onClick={()=>send(preview)}><Send/>{room.practice?'Share sample':'Share with room'}</button>}
    {!room.practice&&<input hidden ref={input} type="file" accept="image/*" aria-label="Choose a photo file" onChange={event=>{
      const file=event.target.files?.[0]
      event.target.value=''
      if(file)void pick(file)
    }}/>}
    <button className={preview?'secondary':'primary'} disabled={blocked} onClick={()=>{
      if(samples?.length)setPreview(samples[(samples.indexOf(preview)+1)%samples.length])
      else input.current?.click()
    }}><Images/>{reading?'Preparing preview…':preview?'Change photo':room.practice?'Choose sample photo':'Choose photo'}</button>
    <button className="text-button photo-pass" disabled={blocked} onClick={()=>send('pass')}>Pass and still vote</button>
    {cover&&preview&&<PhotoCover preview={preview} paused={!!room.pausedMs} close={()=>edit(false)} apply={canvas=>{
      setPreview(preparePreview(canvas))
      edit(false)
    }}/>}
  </section>
}

function Gallery({room,action,busy,socket}:LiveProps){
  const [opened,open]=useState<number>()
  const swipe=useRef<{x:number;y:number;id:number}|null>(null)
  const reveal=room.phase==='reveal'
  const host=room.me==='host'
  const entries=room.photo?.entries??[]
  const mine=host?undefined:room.photo?.mine
  const count=entries.length
  const {selection,show,canCast}=useScreenCue(room,socket,count)
  // A host must explicitly choose each photo. Swiping, closing or using
  // the arrows returns the TV to the ballot without casting the next one.
  useEffect(()=>{
    if(canCast&&selection&&opened!==selection.index)show(-1)
  },[canCast,selection,opened,show])
  useEffect(()=>{
    if(opened===undefined||count<2||room.pausedMs)return
    function move(event:KeyboardEvent){
      if(!document.activeElement?.closest('dialog.photo-zoom'))return
      if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
        event.preventDefault()
        const step=event.key==='ArrowRight'?1:-1
        open(n=>n===undefined?undefined:(n+step+count)%count)
      }
    }
    document.addEventListener('keydown',move)
    return ()=>document.removeEventListener('keydown',move)
  },[opened,count,room.pausedMs])
  const highest=Math.max(0,...entries.map(entry=>entry.votes??0))
  const tied=highest>0&&entries.filter(entry=>entry.votes===highest).length>1
  const onlyMine=count===1&&mine===0
  const canVote=!host&&!reveal&&room.answer===undefined&&!onlyMine
  const vote=(value:number|'pass')=>action({type:'answer',round:room.round,stage:'vote',value},()=>open(undefined))
  const caption=reveal?(highest?tied?'A tie for first':'The room’s favorite':'The photographers'):'Which photo fits best?'
  if(!count)return <><Prompt title={room.prompt} caption="Photo Finish"/><Hint label="No photos this round. Try the next prompt."/></>
  if(room.display&&selection&&!room.pausedMs&&entries[selection.index]){
    const photo=entries[selection.index]
    const owner=reveal&&room.players.find(p=>p.id===photo.author)
    return <section className="photo-feature" aria-live="polite">
      <Prompt title={room.prompt} caption={'Photo '+(selection.index+1)+' of '+count+(owner?' · '+owner.name:'')}/>
      <img src={photo.src} alt={'Photo '+(selection.index+1)} draggable={false}/>
    </section>
  }
  const active=opened!==undefined?entries[opened]:undefined
  const hint=canCast?'Vote on phones. Open a photo, then tap Show on TV.':
    onlyMine?'Yours was the only photo. The others can still vote.':room.answer==='pass'?'You passed on voting.':
    room.answer!==undefined?'Vote locked in':host?'Vote on your phone. Names appear after voting.':'Tap a photo to see it full size and vote.'
  return <section className="photo-gallery">
    <Prompt title={room.prompt} caption={caption}/>
    {!reveal&&<Hint label={hint} positive={typeof room.answer==='number'}/>}
    <div className="photo-grid">
      {entries.map(({src,author,votes=0},i)=>{
        const winner=reveal&&highest>0&&votes===highest
        const picked=i===room.answer
        const owner=reveal&&room.players.find(p=>p.id===author)
        return <button key={i} className={'photo-tile'+(winner?' best':'')+(picked?' picked':'')}
          disabled={room.display||(host&&room.practice)} onClick={()=>open(i)}>
          <img alt={'Photo '+(i+1)} src={src} draggable={false}/>
          <span className="photo-label">
            {owner?<Face player={owner} small/>:<b>{i===mine?'Yours':'#'+(i+1)}</b>}
            {picked&&<CheckCircle2 aria-label="Your vote"/>}
            {reveal&&<strong>{votes}<Users aria-label={votes===1?'vote':'votes'}/></strong>}
          </span>
          {winner&&<span className="photo-win"><Crown aria-label="Most votes"/></span>}
        </button>
      })}
    </div>
    {canVote&&<button className="text-button photo-pass" disabled={busy} onClick={()=>vote('pass')}>Skip vote</button>}
    {active&&opened!==undefined&&!room.pausedMs&&<Modal close={()=>open(undefined)} className="photo-zoom">
      <ModalTitle aria-live="polite">Photo {opened+1} of {count}</ModalTitle>
      <p>{room.prompt}</p>
      <img src={active.src} alt={'Photo '+(opened+1)} draggable={false}
        onPointerDown={e=>{
          if(!e.isPrimary||e.button!==0||count<2)return
          e.currentTarget.setPointerCapture(e.pointerId)
          swipe.current={x:e.clientX,y:e.clientY,id:e.pointerId}
        }}
        onPointerCancel={()=>{swipe.current=null}}
        onPointerUp={e=>{
          const start=swipe.current
          swipe.current=null
          if(start?.id!==e.pointerId)return
          const dx=e.clientX-start.x
          if(Math.abs(dx)>Math.max(40,Math.abs(e.clientY-start.y)*1.5))open((opened+count-Math.sign(dx))%count)
        }}/>
      <div className="photo-flip">
        {count>1&&<button className="secondary" aria-label="Previous photo" onClick={()=>open((opened+count-1)%count)}><ChevronLeft/></button>}
        {canCast?<button className={selection?'secondary photo-stop':'primary'} onClick={()=>show(selection?-1:opened)}>
          <Tv/>{selection?'Stop showing':'Show #'+(opened+1)+' on TV'}
        </button>:canVote&&opened!==mine?<button className="primary" disabled={busy} onClick={()=>vote(opened)}>Vote for #{opened+1}</button>:
          <span>{reveal?room.players.find(p=>p.id===active.author)?.name:opened===mine?'Your photo':room.answer===opened?'Your vote':'Photo #'+(opened+1)}</span>}
        {count>1&&<button className="secondary" aria-label="Next photo" onClick={()=>open((opened+1)%count)}><ChevronRight/></button>}
      </div>
    </Modal>}
  </section>
}

export default function Photo(props:LiveProps){
  const {room}=props
  if(room.stage!=='write'||room.phase==='reveal')return <Gallery key={[room.gameInstance,room.round,room.phase].join('.')} {...props}/>
  const host=room.me==='host'
  return <section className="photo-round">
    <Prompt title={room.prompt} caption="Find a photo"/>
    {host?<><p className="lead">Pick one photo on your phone or pass. Everyone can vote.</p><Responses room={room}/></>:
      room.answer!==undefined?<><Hint label={room.answer==='pass'?'You passed':'Photo sent'} positive/><p className="phone-help">Next, everyone votes.</p></>:
      <PickPhoto {...props}/>}
  </section>
}
