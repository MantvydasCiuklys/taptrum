import {useEffect,useRef,useState} from 'react'
import {AudioLines,ChevronRight,FileAudio,Play,Plus,Square,X} from 'lucide-react'
import {cleanText} from '../../shared/input.mjs'
import {Modal,ModalTitle} from '../Dialog'
import type {Props} from '../players'
import * as sound from '../sound'
import {clearSongs,currentSongs,hasSongs,playClip,readClip,saveSongs,type LocalSong} from './localClips'
import './localSongs.css'

export {clearSongs,hasSongs}

type Draft={
  file:File
  title:string
  offset:string
  prepared?:LocalSong
  error?:string
}

function startAt({offset}:Draft){
  const n=Number(offset)
  return /^\d{0,4}$/.test(offset)?n:-1
}

function Editor({room,action,busy,close}:Props&{close:()=>void}){
  const [rows,setRows]=useState<Draft[]>(()=>currentSongs(room).map(prepared=>({
    file:prepared.file,title:prepared.title,offset:String(prepared.start),prepared,
  })))
  const [allowed,permit]=useState(false)
  const [warning,warn]=useState('')
  const [playing,setPlaying]=useState<File>()
  const selection=useRef<HTMLInputElement>(null)
  const source=useRef<AudioBufferSourceNode|null>(null)
  const active=!!room.playlist?.count
  const lost=active&&!hasSongs(room)
  const pending=rows.find(r=>!r.error&&!r.prepared&&startAt(r)>=0)
  const file=pending?.file
  const start=pending?startAt(pending):0

  function edit(file:File,patch:Partial<Draft>){
    setRows(list=>list.map(r=>r.file===file?{...r,...patch}:r))
  }

  // Serial decoding limits memory on mobile. Let hosts finish typing a
  // start position, and discard stale results after edits or closing.
  useEffect(()=>{
    if(!file)return
    let cancelled=false
    const id=window.setTimeout(async()=>{
      try{
        const result=await readClip(file,start)
        if(!cancelled)edit(file,{prepared:{...result,file,start,title:''}})
      }catch(e){
        if(!cancelled)edit(file,{error:e instanceof Error?e.message:'Couldn’t open this song.'})
      }
    },start?450:0)
    return ()=>{cancelled=true;clearTimeout(id)}
  },[file,start])

  function stop(){
    if(!source.current)return
    source.current.onended=null
    source.current.stop()
    source.current.disconnect()
    source.current=null
    setPlaying(undefined)
  }
  useEffect(()=>()=>{
    if(source.current){
      source.current.onended=null
      source.current.stop()
      source.current.disconnect()
    }
  },[])

  function preview(song:LocalSong){
    stop()
    if(playing===song.file)return
    if(!sound.enabled)sound.toggle()
    sound.unlock()
    const ctx=sound.getContext()
    if(!ctx)return warn('This browser can’t play audio. Try a different browser.')
    setPlaying(song.file)
    source.current=playClip(ctx,song.clip,2)
    source.current.onended=stop
  }

  function add(files:File[]){
    const next=[...rows]
    let message=''
    for(const file of files){
      if(next.length===24){message='You can use up to 24 songs per playlist.';break}
      if(next.some(r=>r.file.name===file.name&&r.file.size===file.size&&r.file.lastModified===file.lastModified)){
        message='Skipped a file you already picked.'
        continue
      }
      const title=file.name.replace(/\.[^.]+$/,'').replace(/_+/g,' ').slice(0,56)
      next.push({file,title,offset:'0'})
    }
    warn(message)
    setRows(next)
  }

  const titles=rows.map(r=>cleanText(r.title,56))
  const keys=titles.map(t=>t.toLowerCase())
  const errors=rows.map((r,i)=>r.error||(startAt(r)<0?'Enter a whole number of seconds.':
    !/[^\p{Cf}\p{Mn}\s]/u.test(titles[i])?'Add a title, up to 56 characters.':
    keys.indexOf(keys[i])!==i?'Give each song a different title.':''))
  const ready=allowed&&rows.length>=4&&!errors.some(Boolean)&&rows.every(r=>r.prepared)
  function apply(){
    if(!ready)return
    stop()
    // Never pass File objects, audio or source filenames to the transport.
    const songs=rows.map((r,i)=>({...r.prepared!,title:titles[i]}))
    action({type:'playlist',titles},()=>{saveSongs(room.code,songs);close()})
  }

  return <Modal close={close} className="song-picker">
    <ModalTitle>Play your own songs</ModalTitle>
    <p>{lost?'This page was reloaded. Choose the files again or switch to built-in tunes.':
      'Pick 4–24 audio files. Music stays on this device until you reload or leave the room. Only the titles you confirm are shared.'}</p>
    <input ref={selection} type="file" accept="audio/*,.wav,.mp3,.m4a,.flac,.ogg" multiple hidden
      onChange={e=>{add(Array.from(e.target.files??[]));e.target.value=''}}/>
    <div className="song-tools">
      <button className="secondary" disabled={busy||rows.length===24} onClick={()=>selection.current?.click()}>
        {rows.length?<><Plus/>Add songs</>:<><FileAudio/>Choose audio files</>}
      </button>
      <span role="status">{pending?'Preparing clips…':rows.length?rows.length+' / 24 songs':'7s minimum'}</span>
    </div>
    {warning&&<p className="song-warning" role="status">{warning}</p>}
    <label className="song-permission">
      <input type="checkbox" checked={allowed} onChange={e=>{if(!e.target.checked)stop();permit(e.target.checked)}}/>
      I have permission to play these songs for this group.
    </label>
    {!!rows.length&&<>
      <div className="song-columns"><span>2s</span><span>Song title</span><span>Start (s)</span></div>
      <div className="song-list">
        {rows.map((r,i)=><div className="song-row" key={r.file.name+r.file.size+'-'+r.file.lastModified}>
          <button disabled={!allowed||!r.prepared||busy} title={allowed?'Preview 2 seconds':'Confirm permission to preview'}
            aria-label={(playing===r.file?'Stop':'Preview')+' song '+(i+1)} onClick={()=>preview(r.prepared!)}>
            {playing===r.file?<Square/>:<Play/>}
          </button>
          <input aria-label={'Song title '+(i+1)} maxLength={56} autoComplete="off" disabled={busy} value={r.title}
            onChange={e=>edit(r.file,{title:e.target.value})}/>
          <input aria-label={'Start in seconds '+(i+1)} inputMode="numeric" autoComplete="off" disabled={busy}
            placeholder="0" maxLength={4} value={r.offset}
            onChange={e=>{
              if(playing===r.file)stop()
              edit(r.file,{offset:e.target.value,prepared:undefined,error:undefined})
            }}/>
          <button disabled={busy} aria-label={'Remove song '+(i+1)} onClick={()=>{
            if(playing===r.file)stop()
            setRows(rows.filter(other=>other!==r))
            warn('')
          }}><X/></button>
          {errors[i]&&<small role="alert">{errors[i]}</small>}
        </div>)}
      </div>
      <p className="song-help">{rows.length<4?'Add '+(4-rows.length)+' more '+(rows.length===3?'song':'songs')+' to play.':
        'Set a start in seconds to skip a quiet intro. Preview the first 2 seconds before you save.'}</p>
    </>}
    <div className="dialog-actions">
      {active?<button className="secondary" disabled={busy} onClick={()=>{
        stop()
        action({type:'playlist',titles:[]},()=>{clearSongs();close()})
      }}>Use built-in tunes</button>:<button className="secondary" onClick={close}>Cancel</button>}
      <button className="primary" disabled={!ready||busy} onClick={apply}>Use playlist</button>
    </div>
  </Modal>
}

export default function LocalSongs(props:Props){
  const [open,show]=useState(false)
  const {room,busy}=props
  if(room.game!=='intro'||room.display||room.me!=='host'&&!room.hosting)return null
  const active=room.playlist?.count
  const lost=!!active&&!hasSongs(room)
  return <>
    <button className={'song-open'+(lost?' song-lost':'')} disabled={busy} aria-haspopup="dialog" onClick={()=>show(true)}>
      <AudioLines/>
      <span>{lost?'Reselect songs or switch to built-in tunes':active?active+' songs from this device':'Play your own songs'}</span>
      <ChevronRight/>
    </button>
    {open&&<Editor {...props} close={()=>show(false)}/>}
  </>
}
