import {useEffect, useState} from 'react'
import {Check, Copy, RefreshCw, ScanLine, MonitorCheck, Wifi, WifiOff} from 'lucide-react'
import {QRCodeSVG} from 'qrcode.react'
import {Modal,ModalTitle} from './Dialog'
import {Picker} from './Picker'
import {useRoomOrigin,lan} from './useRoomOrigin'
import type {Room} from './protocol'

export function atCapacity(room:Room){
  return room.players.filter(p=>!p.left).length+(room.waitingCount??0)>=12
}

export function JoinCard({room,compact=false,live=false}:{room:Room;compact?:boolean;live?:boolean}){
  const {code}=room
  const full=atCapacity(room)
  const {origin,checking,addresses,select,retry}=useRoomOrigin()
  const [copy,setCopy] = useState('')
  const [large, setLarge] = useState(false)
  const url = origin+'/?join='+code
  useEffect(()=>{
    if(!copy)return
    const handle = window.setTimeout(()=>setCopy(''),5500)
    return ()=>window.clearTimeout(handle)
  },[copy])
  const copyLink = async()=>{
    try {
      await navigator.clipboard.writeText(url)
      setCopy('copied')
    } catch {setCopy('manual')}
  }
  const qr=<QRCodeSVG value={url} marginSize={4} size={512} level="M" fgColor="#101012" className="qr-code"/>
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
    {!compact&&(room.tvConnected&&!full?<h2 className="cast-ready" role="status"><MonitorCheck/>TV connected</h2>:
      <h2><ScanLine/>{full?'Room full · Rejoin':'Scan to join'}</h2>)}
    {origin?<button className="qr-link" aria-label="Enlarge QR code" onClick={()=>setLarge(true)}>{qr}</button>:
      <div className="offline-scan" role="status">{checking?'Finding your network…':<>
        <WifiOff/><p>Connect this screen and the phones to the same Wi-Fi.</p>
        <button className="secondary small" onClick={retry}><RefreshCw/>Try again</button>
      </>}</div>}
    <p>Room code</p>
    <div className="code">{code}</div>
    {origin&&(copy==='manual'?<input aria-label="Room link" value={url} readOnly onFocus={e=>e.target.select()} autoFocus/>:
    <button className="copy-link secondary" onClick={copyLink}>{copy?<Check/>:<Copy/>}{copy?'Link copied':full?'Copy rejoin link':'Copy invite link'}</button>)}
    {lan&&origin&&<div className="network-tip"><Wifi/>Same Wi-Fi
      {addresses.length>1&&<Picker label="Network address for phones" className="network-address" value={origin}
        options={addresses.map(link=>({value:link,label:new URL(link).hostname}))}
        onChange={link=>{select(link);setCopy('')}}/>}
    </div>}
    {large&&<Modal className="zoom" close={()=>setLarge(false)}>
      <button onClick={()=>setLarge(false)} aria-label="Shrink QR code">{qr}</button>
      <ModalTitle>{code}</ModalTitle>
      <p>{new URL(origin).host}</p>
    </Modal>}
  </section>
}
