import {lazy,Suspense,useState,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {Check,Copy,RefreshCw,Share2} from 'lucide-react'
import {games} from './games'
import {useRoomOrigin} from './useRoomOrigin'
import {gameSlug} from './previewLinks'
import {previewSetup} from './previewSetup'
import {presetLabel} from './discovery'
import type {Preset} from './lineupLink'
import type {Game} from './protocol'
import CardButton from './CardButton'
import type {CardSource} from './inviteArt'
import {Modal,ModalTitle} from './Dialog'
import './share-preview.css'

const QRCodeSVG=lazy(()=>import('qrcode.react').then(m=>({default:m.QRCodeSVG})))

type LinkProps={path:string;title:string;message:string;help:string;close:()=>void;card?:CardSource;children?:ReactNode}
export function ShareLink({path,title,message,help,close,card,children}:LinkProps){
  const {origin,lan,retry,checking}=useRoomOrigin()
  const url=origin+path
  const [feedback,change]=useState<{url:string;status:'copied'|'manual'}>()
  const status=feedback?.url===url?feedback.status:'ready'
  async function copy(){
    try{
      await navigator.clipboard.writeText(url)
      change({url,status:'copied'})
    }catch{change({url,status:'manual'})}
  }
  async function share(){
    try{
      await navigator.share({title:title+' · Taptrum',text:message,url})
    }catch(e){
      if(!(e instanceof DOMException&&e.name==='AbortError'))change({url,status:'manual'})
    }
  }
  return createPortal(<Modal close={close} className="share-preview">
    <ModalTitle>{title}</ModalTitle>
    {origin&&<p>{help}</p>}
    {children}
    {origin?<>
      {path.length<=1050&&<Suspense fallback={<div className="share-loading" role="status">Making QR code…</div>}>
        <QRCodeSVG value={url} marginSize={4} size={512} level="M" fgColor="#101012" title={title}/>
      </Suspense>}
      <p className="share-scope">{lan?'Use the same Wi-Fi as this device.':'Recipients need access to this site.'}</p>
      <div className="dialog-actions">
        {status==='manual'?<input readOnly autoFocus value={url} aria-label={title+' link'} onFocus={e=>e.target.select()}/>:
          <button className="primary" onClick={copy} aria-live="polite">{status==='copied'?<><Check/>Link copied</>:<><Copy/>Copy link</>}</button>}
        {typeof navigator.share==='function'&&<button className="secondary" aria-label="Share" onClick={share}><Share2/><span>Share</span></button>}
      </div>
      {card&&<CardButton source={card} url={url} lan={lan}/>}
    </>:<div className="preview-network">
      <p role="status">{checking?'Finding your network…':'Connect this device to Wi-Fi to share a link.'}</p>
      {!checking&&<button className="secondary" onClick={retry}><RefreshCw/>Try again</button>}
    </div>}
  </Modal>,document.body)
}

type PreviewProps={id:Game;family:boolean;options?:Preset}

function GameLink({id,family,options,close}:PreviewProps&{close:()=>void}){
  const [include,setInclude]=useState(false)
  const basic=previewSetup(id,family)
  if(basic===undefined)return createPortal(<Modal close={close}>
    <ModalTitle>Preview unavailable</ModalTitle>
    <p role="alert">This game can’t be shared with the current settings.</p>
  </Modal>,document.body)
  const extended=previewSetup(id,family,options)
  const available=extended!==undefined&&extended!==basic
  const details=available&&include
  const path='/?game='+gameSlug(id)+(details?extended:basic)
  const label=details?presetLabel(options):''
  const info=[family?'Family mode':'',label].filter(Boolean).join(' · ')
  const instruction=path.length>1050?'Copy the link to preview.':'Scan to try a round.'
  return <ShareLink path={path} title={games[id].title} close={close}
    message={'Try '+games[id].title+' on Taptrum.'+(info?' '+info:'')}
    card={{kind:'game',game:id,info}} help={instruction+(family?' Family mode stays on.':' No room or player details.')}>
    {available&&<label className="shared-check preview-settings">
      <input type="checkbox" checked={include} onChange={e=>setInclude(e.currentTarget.checked)}/>
      <span>Include game settings<small title={presetLabel(options,true)}>
        {presetLabel(options,(options?.topics?.length??0)<=2)}
      </small></span>
    </label>}
  </ShareLink>
}

export default function SharePreview({id,family,options}:PreviewProps){
  const [open,show]=useState(false)
  return <>
    <button className="share-game" aria-label="Share preview" title="Share preview" aria-haspopup="dialog"
      onClick={()=>show(true)}><Share2/>Share</button>
    {open&&<GameLink id={id} family={family} options={options} close={()=>show(false)}/>}
  </>
}
