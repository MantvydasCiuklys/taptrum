import {lazy,Suspense,useState} from 'react'
import {createPortal} from 'react-dom'
import {Check,Copy,RefreshCw,Share2} from 'lucide-react'
import {games} from './games'
import {useRoomOrigin} from './useRoomOrigin'
import {gameSlug} from './previewLinks'
import type {Game} from './protocol'
import CardButton from './CardButton'
import type {CardSource} from './inviteArt'
import {Modal,ModalTitle} from './Dialog'
import './share-preview.css'

const QRCodeSVG=lazy(()=>import('qrcode.react').then(m=>({default:m.QRCodeSVG})))

type LinkProps={path:string;title:string;message:string;help:string;close:()=>void;card?:CardSource}
export function ShareLink({path,title,message,help,close,card}:LinkProps){
  const {origin,lan,retry,checking}=useRoomOrigin()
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
  return createPortal(<Modal close={close} className="share-preview">
    <ModalTitle>{title}</ModalTitle>
    <p>{help}</p>
    {origin?<>
      {path.length<=1050&&<Suspense fallback={<div className="share-loading" role="status">Making QR code…</div>}>
        <QRCodeSVG value={url} marginSize={4} size={512} level="M" fgColor="#101012" title={title}/>
      </Suspense>}
      <p className="share-scope">{lan?'Use the same Wi-Fi as the host computer.':'Only people with access to this site can open the link.'}</p>
      {status==='manual'&&<input readOnly autoFocus value={url} aria-label={title+' link'} onFocus={e=>e.target.select()}/>}
      <div className="dialog-actions">
        {status!=='manual'&&<button className="primary" onClick={copy} aria-live="polite">{status==='copied'?<><Check/>Link copied</>:<><Copy/>Copy link</>}</button>}
        {typeof navigator.share==='function'&&<button className="secondary" onClick={share}><Share2/>Share</button>}
      </div>
      {card&&<CardButton source={card} url={url} lan={lan}/>}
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
    {open&&<ShareLink path={'/?game='+gameSlug(id)} title={games[id].title} close={()=>show(false)} card={{kind:'game',game:id}}
      message={'Try a round of '+games[id].title+' on Taptrum.'}
      help="Scan to see the rules and try a practice round without joining a room."/>}
  </>
}
