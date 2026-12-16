import {useState} from 'react'
import {createPortal} from 'react-dom'
import {QRCodeSVG} from 'qrcode.react'
import {Check,Copy,RefreshCw,Share2} from 'lucide-react'
import {games} from './games'
import {lan,useRoomOrigin} from './useRoomOrigin'
import {gameSlug} from './previewLinks'
import type {Game} from './protocol'
import {Modal} from './Dialog'

type LinkProps={path:string;title:string;message:string;help:string;close:()=>void}
export function ShareLink({path,title,message,help,close}:LinkProps){
  const {origin,retry,checking}=useRoomOrigin()
  const [status,change]=useState<'ready'|'copied'|'manual'>('ready')
  const url=origin+path
  async function copy(){
    try{
      await navigator.clipboard.writeText(url)
      change('copied')
    }catch{change('manual')}
  }
  async function share(){
    try{
      await navigator.share({title:title+' · Taptrum',text:message,url})
    }catch(e){
      if(!(e instanceof DOMException&&e.name==='AbortError'))change('manual')
    }
  }
  return createPortal(<Modal close={close} titleId="share-title" className="share-preview">
    <h2 id="share-title">{title}</h2>
    <p>{help}</p>
    {origin?<>
      {path.length<=1050&&<QRCodeSVG value={url} marginSize={4} size={512} level="M" fgColor="#101012" title={title}/>}
      <p className="share-scope">{lan?'Use the same Wi-Fi as the host computer.':'Only people with access to this site can open the link.'}</p>
      {status==='manual'&&<input readOnly autoFocus value={url} aria-label={title+' link'} onFocus={e=>e.target.select()}/>}
      <div className="dialog-actions">
        {status!=='manual'&&<button className="primary" onClick={copy} aria-live="polite">{status==='copied'?<><Check/>Link copied</>:<><Copy/>Copy link</>}</button>}
        {typeof navigator.share==='function'&&<button className="secondary" onClick={share}><Share2/>Share</button>}
      </div>
    </>:<div className="preview-network">
      <p role="status">{checking?'Finding your network…':'Connect this device to Wi-Fi to share a link.'}</p>
      {!checking&&<button className="secondary" onClick={retry}><RefreshCw/>Try again</button>}
    </div>}
  </Modal>,document.body)
}

export default function SharePreview({id}:{id:Game}){
  const [open,show]=useState(false)
  return <>
    <button className="exclude-game" aria-haspopup="dialog" onClick={()=>show(true)}><Share2/>Share preview</button>
    {open&&<ShareLink path={'/?game='+gameSlug(id)} title={games[id].title} close={()=>show(false)}
      message={'Try a round of '+games[id].title+' on Taptrum.'}
      help="Scan to see the rules and try a practice round without joining a room."/>}
  </>
}
