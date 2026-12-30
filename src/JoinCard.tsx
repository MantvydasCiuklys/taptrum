import {lazy, Suspense, useEffect, useState} from 'react'
import {Check, Copy, RefreshCw, ScanLine, MonitorCheck, Share2, Wifi, WifiOff, LockKeyhole} from 'lucide-react'
import {QRCodeSVG} from 'qrcode.react'
import {Modal,ModalTitle} from './Dialog'
import {useRoomOrigin} from './useRoomOrigin'
import type {Room} from './protocol'
import {atCapacity} from './players'

const NetworkPicker=lazy(()=>import('./Picker').then(module=>({default:module.Picker<string>})))

function InviteLink({url,full,lan}:{url:string;full:boolean;lan:boolean}){
  const [copy,setCopy]=useState<'ready'|'copied'|'manual'>('ready')
  const [sharing,setSharing]=useState(false)
  const native=typeof navigator.share==='function'
  const copyLabel=full?'Copy rejoin link':'Copy invite link'
  const shareLabel=full?'Share rejoin link':'Share invite'
  useEffect(()=>{
    if(copy!=='copied')return
    const handle = window.setTimeout(()=>setCopy('ready'),3000)
    return ()=>window.clearTimeout(handle)
  },[copy])
  const copyLink = async()=>{
    try {
      await navigator.clipboard.writeText(url)
      setCopy('copied')
    } catch {setCopy('manual')}
  }
  async function share(){
    setSharing(true)
    try{
      const message=full?'Rejoin Taptrum on your original device.':'Join my Taptrum room.'
      await navigator.share({title:'Taptrum',text:message+(lan?' Use the same Wi-Fi as the host.':''),url})
    }catch(e){
      if(!(e instanceof Error&&e.name==='AbortError'))setCopy('manual')
    }finally{setSharing(false)}
  }
  return <>
    <div className="invite-actions">
      {native&&<button className="secondary share-invite" onClick={share} aria-label={shareLabel}
        title={shareLabel} disabled={sharing}><Share2/>{full?'Rejoin':'Invite'}</button>}
      <button className="copy-link secondary" onClick={copyLink} aria-live="polite"
        aria-label={copy==='copied'?'Link copied':copyLabel} title={copyLabel}>
        {copy==='copied'?<Check className="positive"/>:<Copy/>}{!native&&(copy==='copied'?'Link copied':copyLabel)}
      </button>
    </div>
    {copy==='manual'&&<input aria-label="Room link" value={url} readOnly onFocus={e=>e.target.select()}
      onClick={e=>e.currentTarget.select()} autoFocus/>}
  </>
}

export function JoinCard({room,compact=false,live=false}:{room:Room;compact?:boolean;live?:boolean}){
  const {code}=room
  const full=atCapacity(room)
  const {origin,lan,checking,addresses,select,retry}=useRoomOrigin()
  const [large, setLarge] = useState(false)
  const url = origin?new URL('/?join='+code,origin).href:''
  const qr=<QRCodeSVG value={url} marginSize={4} size={512} level="M" fgColor="#101012" className="qr-code" title="Scan to join"/>
  if(room.locked)return live?null:<section className="scan panel locked-scan">
    <LockKeyhole/><h2>Room locked</h2>
    <p>Only returning players can reconnect. Unlock in Room controls to invite someone new.</p>
    <div className="code">{code}</div>
  </section>
  if(live&&full&&!room.players.some(p=>!p.left&&!p.connected))return null
  if(live)return origin?<aside className="join-live">
    <button className="qr-link" aria-label="Enlarge QR code" onClick={()=>setLarge(true)}>{qr}</button>
    <b>{full?'Rejoin':'Join in'}</b><span>{code}</span>
    {large&&<Modal className="zoom" close={()=>setLarge(false)}>
      <button onClick={()=>setLarge(false)} aria-label="Shrink QR code">{qr}</button>
      <ModalTitle>{code}</ModalTitle>
      <p>{new URL(origin).host}</p>
    </Modal>}
  </aside>:null
  return <section className="scan panel">
    {!compact&&(room.tvConnected&&!full?<h2 className="cast-ready" role="status">{room.tvAway?<><WifiOff/>TV reconnecting…</>:<><MonitorCheck/>TV connected</>}</h2>:
      <h2><ScanLine/>{full?'Room full · Rejoin':'Scan to join'}</h2>)}
    {origin?<button className="qr-link" aria-label="Enlarge QR code" onClick={()=>setLarge(true)}>{qr}</button>:
      <div className="offline-scan" role="status">{checking?'Finding your network…':<>
        <WifiOff/><p>Connect this screen and the phones to the same Wi-Fi.</p>
        <button className="secondary small" onClick={retry}><RefreshCw/>Try again</button>
      </>}</div>}
    <p className="join-address">{origin?<>Or go to <b>{new URL(origin).host}</b></>:'Room code'}</p>
    <div className="code">{code}</div>
    {origin&&<InviteLink key={url} url={url} lan={lan} full={full}/>}
    {lan&&origin&&<div className="network-tip"><Wifi/>Same Wi-Fi
      {addresses.length>1&&<Suspense fallback={null}><NetworkPicker label="Network address for phones" className="network-address" value={origin}
        options={addresses.map(link=>({value:link,label:new URL(link).hostname}))}
        onChange={select}/></Suspense>}
    </div>}
    {large&&<Modal className="zoom" close={()=>setLarge(false)}>
      <button onClick={()=>setLarge(false)} aria-label="Shrink QR code">{qr}</button>
      <ModalTitle>{code}</ModalTitle>
      <p>{new URL(origin).host}</p>
    </Modal>}
  </section>
}
