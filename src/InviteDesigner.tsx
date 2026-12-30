import {useEffect,useRef,useState} from 'react'
import {QRCodeCanvas} from 'qrcode.react'
import {Download,RefreshCw,Share2,ZoomIn,ZoomOut} from 'lucide-react'
import {coverIds,loadCovers,paintInvite,type CardSource} from './inviteArt'
import {gameSlug} from './previewLinks'
import './invite-designer.css'

type Export={file:File;href:string;caption:string;story:boolean;url:string}
type Props={source:CardSource;url:string;lan:boolean}

export default function InviteDesigner({source,url,lan}:Props){
  const canvas=useRef<HTMLCanvasElement>(null)
  const qr=useRef<HTMLCanvasElement>(null)
  const [assets,setAssets]=useState<Awaited<ReturnType<typeof loadCovers>>>()
  const [caption,edit]=useState('')
  const [story,change]=useState(false)
  const [large,zoom]=useState(false)
  const [result,ready]=useState<Export>()
  const [problem,warn]=useState('')
  const [attempt,retry]=useState(0)
  const [shareError,notice]=useState(false)
  const room=source.kind==='room'
  const instructions=room?'Includes your live room code. Share only with your guests.':
    source.kind==='lineup'?'Opens a fresh lineup. No player names or room code.':'Your message appears on the card. Scan to preview the game.'
  useEffect(()=>{
    let active=true
    warn('')
    loadCovers(coverIds(source)).then(art=>{if(active)setAssets(art)}).catch(()=>{
      if(active)warn('Couldn’t load the game artwork. Check your connection.')
    })
    return ()=>{active=false}
  },[source,attempt])

  useEffect(()=>{
    if(!assets)return
    let active=true
    const timer=window.setTimeout(()=>{
      try{
        const ctx=canvas.current?.getContext('2d')
        if(!ctx||!qr.current?.width)throw new Error()
        paintInvite(ctx,source,assets,qr.current,new URL(url).host,lan,story,caption)
        ctx.canvas.toBlob(blob=>{
          if(!active)return
          if(!blob){warn('Couldn’t prepare the download.');return}
          const name=source.kind==='game'?gameSlug(source.game)+(story?'-story':'-post'):room?'invitation':'lineup'
          const file=new File([blob],'taptrum-'+name+'.png',{type:'image/png'})
          ready({file,href:URL.createObjectURL(file),caption,story,url})
        },'image/png')
      }catch{warn('Couldn’t prepare the download.')}
    },caption?110:0)
    return ()=>{active=false;clearTimeout(timer)}
  },[assets,caption,story,url,source,room,lan])
  useEffect(()=>()=>{if(result)URL.revokeObjectURL(result.href)},[result])
  const download=result?.caption===caption&&result.story===story&&result.url===url&&!problem?result:undefined
  const canShare=download&&navigator.canShare?.({files:[download.file]})
  async function share(){
    if(!download)return
    notice(false)
    try{await navigator.share({files:[download.file]})}
    catch(e){if(!(e instanceof Error&&e.name==='AbortError'))notice(true)}
  }
  return <div className={'invite-studio'+(large?' expanded':'')}>
    <QRCodeCanvas value={url} ref={qr} size={720} marginSize={4} level="M" fgColor="#101012" hidden/>
    <button type="button" className="invite-proof" aria-label={large?'Back to card settings':'Enlarge card'}
      aria-pressed={large} disabled={!assets} onClick={()=>zoom(!large)}>
      <canvas ref={canvas} width="1080" height="1350" role="img"
        aria-label={(room?'Invite to room '+source.code:'Taptrum game card')+(caption?' · '+caption:'')}/>
      {!assets&&!problem?<span role="status">Loading artwork…</span>:large?<ZoomOut/>:<ZoomIn/>}
    </button>
    <div className="invite-edit">
      <div className="invite-shape" role="group" aria-label="Card format">
        <button type="button" aria-pressed={!story} onClick={()=>change(false)}>Post <span>4:5</span></button>
        <button type="button" aria-pressed={story} onClick={()=>change(true)}>Story <span>9:16</span></button>
      </div>
      <label>Message <span>Optional</span>
        <input maxLength={44} value={caption} onChange={event=>edit(event.target.value)}
          placeholder="Friday at 8 · Bring a friend" autoComplete="off"/>
      </label>
      <p>{instructions}{lan&&' Use the same Wi-Fi.'}</p>
      {shareError&&<p role="alert">Sharing is unavailable. Download the image to send it.</p>}
      {problem?<><p role="alert">{problem}</p>
        <button type="button" className="secondary" onClick={()=>retry(n=>n+1)}><RefreshCw/>Try again</button>
      </>:<div className="invite-export">
        {canShare&&<button type="button" className="secondary" onClick={share}><Share2/>Share</button>}
        {download?<a href={download.href} className="primary" download={download.file.name}><Download/>Download</a>:
          <button type="button" className="primary" disabled>Preparing…</button>}
      </div>}
    </div>
  </div>
}
