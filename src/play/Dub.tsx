import {useEffect,useRef,useState,useSyncExternalStore} from 'react'
import {BellRing,Bot,Bubbles,Check,Clapperboard,Play,RotateCcw,Send,TrendingDown,Trophy,Volume2,VolumeX,Waves} from 'lucide-react'
import {cleanText} from '../../shared/input.mjs'
import {Face,type Props} from '../players'
import * as sound from '../sound'
import {Hint} from './controls'
import {DubFilm} from './DubFilm'
import {effects,playEffect} from './DubEffects'
import {useDraft} from './useDraft'
import {returnCloses} from './returnKey'
import {useLastCall} from './useLastCall'
import './dub.css'

const takeMs=5000
const length=52
const synth=typeof window!=='undefined'&&'speechSynthesis' in window?window.speechSynthesis:null
function localVoices(){
  try{
    if(typeof SpeechSynthesisUtterance==='undefined')return []
    return synth?.getVoices().filter(v=>v.localService&&/^en\b/i.test(v.lang))??[]
  }catch{return []}
}

// Keep speech synthesis on the device. Some browsers expose only network
// voices or require a gesture for speech. Captions play in either case.
function usePlayback(line:string,index:number,enabled:boolean,repeat:number,effect:number){
  useEffect(()=>{
    if(enabled&&effect&&line)return playEffect(effect)
  },[enabled,line,index,repeat,effect])
  const [unavailable,fail]=useState(false)
  const [speaking,talk]=useState(false)
  const [ready,setReady]=useState(()=>!!localVoices().length)
  useEffect(()=>{
    const refresh=()=>setReady(!!localVoices().length)
    refresh()
    synth?.addEventListener?.('voiceschanged',refresh)
    return ()=>synth?.removeEventListener?.('voiceschanged',refresh)
  },[])
  useEffect(()=>{
    talk(false)
    fail(false)
    if(!enabled||!line||!ready||!synth||document.hidden)return
    const voices=localVoices()
    if(!voices.length)return
    const speech=new SpeechSynthesisUtterance(line)
    speech.voice=voices[index%voices.length]
    speech.lang=speech.voice.lang
    speech.pitch=[1.05,.81,1.22,.96][index%4]
    speech.rate=line.length>39?1.26:1.04
    let active=true
    speech.onstart=()=>{if(active)talk(true)}
    speech.onend=()=>{if(active)talk(false)}
    speech.onerror=()=>{if(active){fail(true);talk(false)}}
    const stop=()=>{
      active=false
      if(synth.speaking||synth.pending)synth.cancel()
    }
    const hide=()=>{if(document.hidden){stop();talk(false)}}
    document.addEventListener('visibilitychange',hide)
    // Keep retries in the same gesture where possible. Auto playback
    // starts once the object is in place and the character turns to it.
    const play=()=>{
      if(active&&!document.hidden)try{synth.speak(speech)}catch{fail(true)}
    }
    const start=repeat&&!effect?undefined:window.setTimeout(play,710)
    if(repeat&&!effect)play()
    const end=window.setTimeout(()=>{stop();talk(false)},takeMs-50)
    return ()=>{
      clearTimeout(start)
      clearTimeout(end)
      document.removeEventListener('visibilitychange',hide)
      stop()
    }
  },[enabled,line,ready,index,repeat,effect])
  return {speaking,ready,unavailable}
}

const icons=[BellRing,Waves,Bubbles,Bot,TrendingDown]

function Effects({value,choose}:{value:number;choose:(id:number)=>void}){
  const enabled=useSyncExternalStore(sound.onChange,sound.isEnabled)
  const preview=useRef<(()=>void)|undefined>(undefined)
  useEffect(()=>()=>{preview.current?.()},[enabled])
  function pick(id:number){
    preview.current?.()
    choose(value===id?0:id)
    if(enabled&&value!==id){
      sound.unlock()
      preview.current=playEffect(id)
    }
  }
  return <section className="dub-effects" aria-label="Optional sound effect">
    <span>Sound for another line <small>{!enabled?'Preview muted':value?'Tap again to clear':'Optional'}</small></span>
    <div>{effects.map((name,i)=>{
      const active=value===i+1
      const Icon=active?Check:icons[i]
      return <button key={name} type="button" aria-pressed={active} onClick={()=>pick(i+1)}><Icon/>{name}</button>
    })}</div>
  </section>
}

function Write({room,action,busy}:Props){
  const [text,edit]=useDraft(room)
  const [run,replay]=useState(0)
  const [effect,setEffect]=useState(0)
  const host=room.me==='host'
  const scene=room.dub!
  const line=cleanText(text,length)
  const filled=/[^\p{Cf}\p{Mn}\s]/u.test(line)
  const sent=room.answer!==undefined
  const send=()=>{
    if(!busy&&!sent&&filled)action({type:'answer',stage:'write',value:line,effect,round:room.round})
  }
  useLastCall(room,sent,send)
  return <section className="dub-stage dub-write">
    <div className="dub-screen">
      <DubFilm key={run} scene={scene} speaking={false}/>
      <h1 className="dub-caption">{room.prompt}</h1>
      {!room.display&&<button className="dub-again" aria-label="Replay scene" title="Replay scene" onClick={()=>replay(v=>v+1)}><RotateCcw/></button>}
    </div>
    <div className="dub-script">
      <span className="dub-label"><Clapperboard/>{scene.drawing?.length?'From your group’s sketchbook':'Missing dialogue'}</span>
      <h2>What does the {scene.role} say?</h2>
      {host?<p>Write one line on your phone. Add a sound effect for someone else’s line, then vote for the funniest take.</p>:
        room.answer!==undefined?<Hint positive label="Line submitted. Get ready to vote."/>:
        <form onSubmit={e=>{
          e.preventDefault()
          send()
        }}>
          <textarea {...returnCloses} aria-label="Your line" placeholder="Give them a line…" rows={2}
            autoComplete="off" maxLength={length} value={text}
            onChange={e=>edit(e.target.value.replace(/\n+/g,' '))}/>
          <Effects value={effect} choose={setEffect}/>
          <div><small>{text.length} / {length}</small>
            <button type="submit" className="primary" disabled={!filled||busy}>Send line<Send/></button>
          </div>
          <p>Lines may be read aloud. Keep yours anonymous. If time runs out, we send what you have.</p>
        </form>}
    </div>
  </section>
}

function Reel({room,busy,action}:Props){
  const scene=room.dub!
  const choices=room.choices??[]
  const n=choices.length
  const reveal=room.phase==='reveal'
  const host=room.me==='host'
  const display=room.display||(room.practice&&host)
  const speaker=room.practice?!host:!display&&(host||!!room.hosting)
  const enabled=useSyncExternalStore(sound.onChange,sound.isEnabled)
  const votes=Object.values(room.answers??{})
  const counts=choices.map((_,i)=>votes.filter(v=>v===i).length)
  const high=Math.max(0,...counts)
  const best=high?counts.indexOf(high):0
  const ties=counts.filter(v=>v===high).length
  const locked=typeof room.answer==='number'
  const alone=n===1&&room.mine===0
  // Schedule from the server's elapsed time so a late join, refresh or
  // sleeping phone resumes at the same take as the presenter.
  const [origin]=useState(()=>Date.now()-Math.max(0,room.serverNow-(scene.startedAt??room.serverNow)))
  const [cursor,seek]=useState(()=>reveal?best:Math.floor((Date.now()-origin)/takeMs))
  const [manual,choose]=useState<{index:number;repeat:number}>()
  useEffect(()=>{
    if(reveal||cursor>=n)return
    const handle=window.setTimeout(()=>{
      seek(Math.max(cursor+1,Math.floor((Date.now()-origin)/takeMs)))
    },Math.max(0,origin+(cursor+1)*takeMs-Date.now()))
    return ()=>window.clearTimeout(handle)
  },[cursor,reveal,n,origin])
  useEffect(()=>{
    if(!manual||reveal)return
    const handle=window.setTimeout(()=>choose(undefined),takeMs)
    return ()=>window.clearTimeout(handle)
  },[manual,reveal])
  const index=manual?.index??(cursor<n?cursor:n-1)
  const rolling=!!manual||cursor<n
  const line=choices[index]
  const writer=room.players.find(p=>p.id===room.authors?.[index])
  const audible=enabled&&(speaker||!!manual)
  const effect=scene.effects?.[index]??0
  const voice=usePlayback(rolling?line:'',index,audible,manual?.repeat??0,effect)
  if(!n)return <Hint label="No lines this time. Try a new scene."/>
  function replay(i:number){
    sound.unlock()
    choose(prev=>({index:i,repeat:(prev?.repeat??0)+1}))
  }
  const heading=reveal?!high?'No votes this time':ties>1?'Tied for first':'Best line':locked?'Vote locked in':alone?'Waiting for votes':'Pick the funniest take'
  return <section className={'dub-stage dub-reel'+(n>6?' dub-long':'')}>
    <div className="dub-projection">
      <div className="dub-screen">
        <DubFilm scene={scene} key={[index,manual?.repeat].join('.')} speaking={voice.speaking}
          subtitled={rolling&&(!audible||!voice.ready||voice.unavailable)}/>
        <div className="dub-caption" aria-live="polite">
          <span>{reveal&&high&&counts[index]===high?'Crowd favorite'+(writer?' · '+writer.name:''):'Take '+(index+1)+' / '+n}
            {effects[effect-1]&&<span className="dub-effect-name">[{effects[effect-1]}]</span>}
          </span>
          <strong>{line}</strong>
        </div>
      </div>
      <h2>{room.prompt}</h2>
      {(speaker||!!manual)&&!room.display&&
        <p className="dub-audio">{!enabled?<><VolumeX/>Muted · captions only</>:
          voice.unavailable?<><VolumeX/>Tap play to retry the voice</>:
          voice.ready?<><Volume2/>Local voice playback</>:<>Read it out loud!</>}</p>}
    </div>
    <div className="dub-ballot">
      <h1>{heading}</h1>
      <div className="dub-takes">
        {choices.map((text,i)=>{
          const mine=i===room.mine
          const picked=i===room.answer
          const winner=reveal&&counts[i]===high&&high>0
          const author=room.players.find(p=>p.id===room.authors?.[i])
          return <div key={i} className={'dub-take'+(picked?' dub-picked':'')+(winner?' dub-won':'')+(index===i?' dub-current':'')}>
            <button className="dub-vote" disabled={host||mine||locked||reveal||busy}
              onClick={()=>action({type:'answer',stage:'vote',value:i,round:room.round})}
              aria-label={reveal?undefined:mine?'Your line, '+text:'Vote for take '+(i+1)+', '+text}>
              <b>{i+1}</b><span>{text}
                {reveal&&author?<span className="dub-credit"><Face player={author} small/>
                  <span>{winner&&<Trophy/>}{counts[i]} {counts[i]===1?'vote':'votes'}</span>
                </span>:mine?<small>Your line</small>:picked?<small><Check/>Your vote</small>:null}
              </span>
            </button>
            {!display&&<button className="dub-replay" title="Play take" aria-label={'Play take '+(i+1)} onClick={()=>replay(i)}>
              <Play fill="currentColor"/>
            </button>}
          </div>
        })}
      </div>
    </div>
  </section>
}

export default function Dub(props:Props){
  const {room}=props
  if(!room.dub)return null
  return room.stage==='write'&&room.phase==='play'?<Write {...props}/>:<Reel key={room.phase} {...props}/>
}
