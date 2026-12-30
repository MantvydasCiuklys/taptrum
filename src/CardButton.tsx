import {lazy,Suspense,useState} from 'react'
import {createPortal} from 'react-dom'
import {ImageDown} from 'lucide-react'
import type {CardSource} from './inviteArt'
import {Modal,ModalTitle} from './Dialog'

const InviteDesigner=lazy(()=>import('./InviteDesigner'))

export default function CardButton({source,url,lan}:{source:CardSource;url:string;lan:boolean}){
  const [making,open]=useState<CardSource>()
  const room=source.kind==='room'
  // Longer plans can still be sent as links. A very dense QR cannot
  // survive being scaled down again in a group chat.
  if(url.length>460)return null
  const label=room?'Make an invitation card':source.kind==='lineup'?'Make a lineup card':'Make a game card'
  return <>
    <button type="button" className={room?'secondary room-card-button':'text-button make-card'}
      title={label} aria-label={label} aria-haspopup="dialog" onClick={()=>open(source)}>
      <ImageDown/>{!room&&label}
    </button>
    {making&&createPortal(<Modal pinned className="card-maker" close={()=>open(undefined)}>
      <ModalTitle>{room?'Invitation card':source.kind==='lineup'?'Lineup card':'Game card'}</ModalTitle>
      <Suspense fallback={<p role="status">Preparing the artwork…</p>}>
        <InviteDesigner source={making} url={url} lan={lan}/>
      </Suspense>
    </Modal>,document.body)}
  </>
}
