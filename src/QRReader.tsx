import {useEffect,useRef,useState} from 'react'
import {Camera,Cast,Image,Keyboard,Lock,ScanLine,Users} from 'lucide-react'
import {createLens} from './qrLens'
import {parseScan,type CodeKind} from './scanCode'
import './qr-reader.css'

type State='ready'|'starting'|'live'|'file'
type Props={kind:CodeKind;accept:(code:string)=>void;close:()=>void;switchTo?:(code:string)=>void}

function cameraHelp(error:unknown){
  const reason=error instanceof DOMException?error.name:''
  if(reason==='NotAllowedError'||reason==='SecurityError')
    return 'Camera access is off. Allow it in your browser settings, choose a photo or type the code.'
  if(reason==='NotReadableError')return 'The camera is busy. Close other camera apps and try again.'
  if(reason==='NotFoundError')return 'No camera found. Choose a photo or type the code.'
  return 'Couldn’t start the camera. Try a photo or enter the code.'
}

export default function QRReader({kind,accept,close,switchTo}:Props){
  const [state,setState]=useState<State>('ready')
  const [other,offer]=useState('')
  const [note,tell]=useState('')
  const [extra,advise]=useState(false)
  const video=useRef<HTMLVideoElement>(null)
  const file=useRef<HTMLInputElement>(null)
  const release=useRef<(()=>void)|null>(null)
  const current=useRef(0)
  const available=window.isSecureContext&&!!navigator.mediaDevices?.getUserMedia
  const target=kind==='room'?'the host’s room QR':'the TV pairing QR'
  const active=state==='starting'||state==='live'
  function stop(){
    current.current++
    release.current?.()
    release.current=null
  }
  useEffect(()=>{
    const suspend=()=>{
      if(!release.current)return
      stop()
      setState('ready')
      tell('Scanner paused. Try again when you’re ready.')
    }
    const hide=()=>{if(document.hidden)suspend()}
    document.addEventListener('visibilitychange',hide)
    window.addEventListener('pagehide',suspend)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      window.removeEventListener('pagehide',suspend)
      stop()
    }
  },[])

  function done(raw:string){
    const result=parseScan(raw,kind)
    if(!result.value){
      if(result.other&&switchTo){
        reset(result.problem)
        offer(result.other)
        return true
      }
      tell(result.problem??'Try a different QR code.')
      return false
    }
    stop()
    accept(result.value)
    return true
  }
  function reset(message=''){
    stop()
    offer('')
    advise(false)
    setState('ready')
    tell(message)
  }
  async function camera(){
    offer('')
    reset()
    const id=current.current
    setState('starting')
    const lens=createLens()
    const feed=video.current!
    let timer=0
    let guide=0
    let stream:MediaStream|undefined
    function ended(){
      if(id===current.current)reset('The camera stopped. Try again or choose a photo.')
    }
    release.current=()=>{
      window.clearTimeout(timer)
      window.clearTimeout(guide)
      lens.close()
      for(const track of stream?.getTracks()??[]){
        track.removeEventListener('ended',ended)
        track.stop()
      }
      feed.pause()
      feed.srcObject=null
    }
    async function read(){
      if(id!==current.current)return
      try{
        if(feed.readyState>=2){
          const raw=await lens.scan(feed)
          if(id!==current.current||raw&&done(raw))return
        }
        timer=window.setTimeout(read,180)
      }catch{
        if(id===current.current)reset('The scanner couldn’t read this camera. Choose a photo or type the code.')
      }
    }
    try{
      const result=await navigator.mediaDevices.getUserMedia({
        video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:960}},audio:false,
      })
      if(id!==current.current){for(const track of result.getTracks())track.stop();return}
      stream=result
      for(const track of stream.getVideoTracks())track.addEventListener('ended',ended)
      feed.srcObject=stream
      feed.muted=true
      await feed.play()
      if(id!==current.current)return
      setState('live')
      guide=window.setTimeout(()=>advise(true),8000)
      void read()
    }catch(error){if(id===current.current)reset(cameraHelp(error))}
  }

  async function photo(blob:File){
    reset()
    if(!/^image\/(png|jpe?g|webp|avif|heic|heif)$/i.test(blob.type)){
      tell('Choose a screenshot or photo of the QR code.')
      return
    }
    if(blob.size>20_000_000){
      tell('Try a smaller image or crop it around the QR code.')
      return
    }
    const id=current.current
    setState('file')
    const lens=createLens()
    const url=URL.createObjectURL(blob)
    const picture=document.createElement('img')
    release.current=()=>{
      URL.revokeObjectURL(url)
      picture.removeAttribute('src')
      lens.close()
    }
    try{
      picture.src=url
      await picture.decode()
      if(id!==current.current)return
      const raw=await lens.scan(picture)
      if(id!==current.current)return
      if(!raw)return reset('No QR found. Try cropping the picture closer to the code.')
      if(!done(raw)){
        stop()
        setState('ready')
      }
    }catch{if(id===current.current)reset('This image couldn’t be read. Try a screenshot or type the code.')}
  }
  return <div className="scan-content">
    <div className={'scan-preview '+(active?'camera':'')}>
      <video ref={video} muted playsInline aria-label="Camera view"/>
      <ScanLine aria-hidden="true"/>
    </div>
    <p role="status" className={note?'scan-issue':''}>{note||(
      state==='file'?'Reading the photo…':
      state==='starting'?'Waiting for camera access…':
      state==='live'?extra?'Move closer, keep all four corners in view and hold still.':'Point your camera at '+target+'.':
      available?'Scan '+target+' or choose a screenshot.':'Choose a photo of '+target+' or enter the code by hand.'
    )}</p>
    <div className="scan-options">
      {other&&switchTo?<button type="button" className="primary" onClick={()=>switchTo(other)}>
        {kind==='room'?<><Cast/>Play on TV · {other}</>:<><Users/>Open Join room · {other}</>}
      </button>:null}
      {other?<button type="button" className="secondary" onClick={()=>reset()}>Scan a different code</button>:
        available&&(active?<button type="button" className="secondary" onClick={()=>reset()}>Stop camera</button>:
        <button type="button" className="primary" disabled={state==='file'} onClick={camera}><Camera/>Use camera</button>)}
      {!other&&<button type="button" className={available?'secondary':'primary'} disabled={state==='file'}
        onClick={()=>{reset();file.current?.click()}}><Image/>Choose photo</button>}
      <input type="file" ref={file} accept="image/png,image/jpeg,image/webp,image/heic,image/heif,image/avif" hidden
        onChange={e=>{const source=e.currentTarget.files?.[0];e.currentTarget.value='';if(source)void photo(source)}}/>
      <button type="button" className="text-button" onClick={close}><Keyboard/>Type code instead</button>
    </div>
    <small><Lock/>Images stay on this device.</small>
  </div>
}
