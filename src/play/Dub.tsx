import {useEffect,useRef,useState,useSyncExternalStore} from 'react'
import {BellRing,Bird,Bot,Bubbles,Check,Clapperboard,Clock,Drum,Play,RadioTower,RotateCcw,Send,Sparkles,TrendingDown,Trophy,Vibrate,Volume2,VolumeX,Waves,Wind,Zap} from 'lucide-react'
import type {Socket} from 'socket.io-client'
import {cleanText} from '../../shared/input.mjs'
import {Face,type Props} from '../players'
import * as sound from '../sound'
import {Hint} from './controls'
import {DubFilm} from './DubFilm'
import {playEffect,soundBank} from './DubEffects'
import {useDraft} from './useDraft'
import {returnCloses} from './returnKey'
import {useLastCall} from './useLastCall'
import {useDisplayPages} from './useDisplayPages'
import {takeMs,useScreenCue} from './useScreenCue'
import {synth as engine,localVoices,useLocalVoice} from './localVoices'
import './dub.css'

const synth=engine
const length=52
type LiveProps=Props & {socket?:Socket}

// Keep speech synthesis on the device. Some browsers expose only network
// voices or require a gesture for speech. Captions play in either case.
function usePlayback(line:string,index:number,enabled:boolean,repeat:number,effect:number,set:string){
  useEffect(()=>{
    if(enabled&&effect&&line)return playEffect(effect,set)
  },[enabled,line,index,repeat,effect,set])
  const [unavailable,fail]=useState(false)
  const [speaking,talk]=useState(false)
  const ready=useLocalVoice()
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

const icons={
  Bell:BellRing,Boing:Waves,Pop:Bubbles,Bleep:Bot,Womp:TrendingDown,
  Zap,Rattle:Drum,Tick:Clock,Buzz:Vibrate,Crash:Sparkles,
  Splash:Waves,Wind,Clunk:Drum,Chirp:Bird,Laser:RadioTower,
}

function Effects({value,choose,set}:{value:number;choose:(id:number)=>void;set:string}){
  const enabled=useSyncExternalStore(sound.onChange,sound.isEnabled)
  const preview=useRef<(()=>void)|undefined>(undefined)
  useEffect(()=>()=>{preview.current?.()},[enabled])
  function pick(id:number){
    preview.current?.()
    choose(value===id?0:id)
    if(enabled&&value!==id){
      sound.unlock()
      preview.current=playEffect(id,set)
    }
  }
  return <section className="dub-effects" aria-label="Optional sound effect">
    <span>Sound for another line <small>{!enabled?'Preview muted':value?'Tap again to clear':'Optional'}</small></span>
    <div>{soundBank(set).map((name,i)=>{
      const active=value===i+1
      const Icon=active?Check:icons[name]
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
        room.answer!==undefined?<Hint positive label="Line sent. Next, everyone votes."/>:
        <form onSubmit={e=>{
          e.preventDefault()
          send()
        }}>
          <textarea {...returnCloses} aria-label="Your line" placeholder="Give them a line…" rows={2}
            autoComplete="off" maxLength={length} value={text}
            onChange={e=>edit(e.target.value.replace(/\n+/g,' '))}/>
          <Effects value={effect} choose={setEffect} set={scene.set}/>
          <div><small>{text.length} / {length}</small>
            <button type="submit" className="primary" disabled={!filled||busy}>Send line<Send/></button>
          </div>
          <p>Lines may play aloud. Stay anonymous. We send your draft when time runs out.</p>
        </form>}
    </div>
  </section>
}

function Reel({room,busy,action,socket}:LiveProps){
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
  const {selection:manual,show}=useScreenCue(room,socket,n)
  // The live queue stays intact while people vote. Only the TV credits
  // rotate, with the same take numbers as every phone and the host.
  const size=reveal&&n>6?Math.ceil(n/2):Math.max(n,1)
  const {visible,pages}=useDisplayPages(room,choices.map((_,i)=>i),size,room.flow||room.autoNext?4800:3000)
  const projection=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(reveal||cursor>=n)return
    const handle=window.setTimeout(()=>{
      seek(Math.max(cursor+1,Math.floor((Date.now()-origin)/takeMs)))
    },Math.max(0,origin+(cursor+1)*takeMs-Date.now()))
    return ()=>window.clearTimeout(handle)
  },[cursor,reveal,n,origin])
  const index=manual?.index??(cursor<n?cursor:n-1)
  const rolling=!!manual||cursor<n
  const line=choices[index]
  const writer=room.players.find(p=>p.id===room.authors?.[index])
  const audible=enabled&&!display&&(speaker||!!manual)
  const effect=scene.effects?.[index]??0
  const effects=soundBank(scene.set)
  const voice=usePlayback(rolling?line:'',index,audible,manual?.repeat??0,effect,scene.set)
  if(!n)return <Hint label="No lines this time. Try a new scene."/>
  function replay(i:number){
    sound.unlock()
    show(i)
    // In a long ballot the captions are off screen when replay is tapped.
    const film=projection.current
    if(film&&film.getBoundingClientRect().top<0)film.scrollIntoView({block:'nearest'})
  }
  const heading=reveal?!high?'No votes this time':ties>1?'Tied for first':'Best line':locked?'Vote locked in':alone?'Waiting for votes':'Pick the funniest take'
  return <section className={'dub-stage dub-reel'+(n>6?' dub-long':'')+(reveal&&n>8&&pages===1?' dub-credits':'')}>
    <div className="dub-projection" ref={projection}>
      <h2>{room.prompt}</h2>
      <div className="dub-screen">
        <DubFilm scene={scene} key={[index,manual?.repeat].join('.')} speaking={voice.speaking}
          subtitled={rolling&&(!audible||!voice.ready||voice.unavailable)}/>
        <div className="dub-caption" aria-live="polite">
          <span>{reveal&&high&&counts[index]===high?'Crowd favorite'+(writer?' · '+writer.name:''):
            reveal&&writer?'Take '+(index+1)+' · '+writer.name:'Take '+(index+1)+' / '+n}
            {effects[effect-1]&&<span className="dub-effect-name">[{effects[effect-1]}]</span>}
          </span>
          <strong>{line}</strong>
        </div>
      </div>
      {(speaker||!!manual)&&!room.display&&
        <p className="dub-audio">{!enabled?<><VolumeX/>Muted · captions only</>:
          voice.unavailable?<><VolumeX/>Tap play to retry the voice</>:
          voice.ready?<><Volume2/>Local voice playback</>:<>Read it out loud!</>}</p>}
    </div>
    <div className="dub-ballot">
      <h1>{heading}{pages>1&&<span className="dub-page">Takes {visible[0]+1}–{visible.at(-1)!+1} of {n}</span>}</h1>
      <div className="dub-takes">
        {visible.map(i=>{
          const text=choices[i]
          const mine=i===room.mine
          const picked=i===room.answer
          const winner=reveal&&counts[i]===high&&high>0
          const author=room.players.find(p=>p.id===room.authors?.[i])
          return <div key={i} className={'dub-take'+(picked?' dub-picked':'')+(winner?' dub-won':'')+(index===i?' dub-current':'')}>
            <button className="dub-vote" disabled={host||mine||locked||reveal||busy}
              onClick={()=>action({type:'answer',stage:'vote',value:i,round:room.round})}
              aria-label={reveal?undefined:mine?'Your line, '+text:'Vote for take '+(i+1)+', '+text}>
              <b>{i+1}</b><span><span className="dub-quote">{text}</span>
                {reveal&&author?<span className="dub-credit"><Face player={author} small/>
                  <span>{winner&&<Trophy/>}{counts[i]} {counts[i]===1?'vote':'votes'}</span>
                </span>:mine?<small>Your line</small>:picked?<small><Check/>Your vote</small>:null}
                {reveal&&scene.myCue===i&&<small className="dub-credit-cue"><Volume2/>Your sound · {effects[(scene.effects?.[i]??0)-1]}</small>}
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

export default function Dub(props:LiveProps){
  const {room}=props
  if(!room.dub)return null
  const key=[room.gameInstance,room.round,room.phase].join('.')
  return room.stage==='write'&&room.phase==='play'?<Write key={key} {...props}/>:<Reel key={key} {...props}/>
}
