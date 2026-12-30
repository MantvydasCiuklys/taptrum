import {memo,useEffect,useMemo,useState} from 'react'
import {CheckCircle2,Crown,Grid2x2,Mic,Play,RotateCcw,Send,Square,Undo2,Users,Volume2,X} from 'lucide-react'
import type {Socket} from 'socket.io-client'
import type {Room} from '../protocol'
import {Face,type Props} from '../players'
import * as sound from '../sound'
import {Prompt,Hint} from './controls'
import {Responses} from './Responses'
import {banks,compose,effects,sampleRate,transform,waveform,type Effect,type Pad} from './boothAudio'
import {useBooth} from './useBooth'
import {useAlbum} from './useAlbum'
import './soundbooth.css'

type LiveProps=Props & {socket?:Socket}

function Meter({bars,duration}:{bars:number[];duration?:number}){
  return <span aria-hidden className={'booth-bars'+(duration?' sweeping':'')}
    style={duration?{animationDuration:duration+'s'}:undefined}>
    {bars.map((level,i)=><i key={i} style={{height:Math.max(7,level*100)+'%'}}/>)}
  </span>
}
const Wave=memo(function Wave({clip,active}:{clip:string;active:boolean}){
  const bars=useMemo(()=>waveform(clip),[clip])
  return <Meter bars={bars} duration={active?clip.length*.75/sampleRate:undefined}/>
})

function Recorder({room,action,busy}:Props){
  const [mixing,mix]=useState(!!room.practice)
  const [bank,select]=useState(Math.max(0,room.round-1)%banks.length)
  const {name,pads}=banks[bank]
  const [sequence,arrange]=useState<Pad[]>([])
  const [take,save]=useState('')
  const [effect,apply]=useState<Effect>('Original')
  const {playing,play,stop,meter,record,finish,problem,enabled}=useBooth(!!room.pausedMs)
  const raw=useMemo(()=>mixing?compose(sequence):take,[mixing,sequence,take])
  const clip=useMemo(()=>raw?transform(raw,effect):'',[raw,effect])
  function send(value:string){
    stop()
    action({type:'answer',stage:'write',value,round:room.round})
  }
  function change(pad?:Pad){
    stop()
    const next=pad?[...sequence,pad]:sequence.slice(0,-1)
    arrange(next)
    // A pad previews only itself. Preview always plays the complete take.
    if(pad)void play([transform(compose([pad]),effect)],-1)
  }
  function reset(){
    stop()
    save('')
    arrange([])
    apply('Original')
    mix(!!room.practice)
  }
  const access=typeof AudioWorkletNode!=='undefined'&&window.isSecureContext&&!!navigator.mediaDevices?.getUserMedia
  return <section className="booth-recorder">
    {meter?<div className="booth-deck live" role="status">
      {meter.seconds<0?<><Mic/><strong>Allow mic access to start</strong><small>Recording stops after 3 seconds.</small></>:<>
        <span className="booth-rec">Recording · {(3-meter.seconds).toFixed(1)}s</span>
        <Meter bars={[...Array(42-meter.bars.length).fill(0),...meter.bars]}/>
        <button className="secondary" onClick={finish} disabled={meter.seconds<.3}><Square/>Finish take</button>
      </>}
      <button className="text-button" onClick={stop}>Cancel</button>
    </div>:mixing?<div className="booth-deck">
      <div className="booth-sequence">
        <div role="group" aria-label="Sound bank" className="booth-banks">
          {banks.map((entry,i)=><button className="booth-bank" key={entry.name} aria-pressed={bank===i}
            onClick={()=>select(i)}>{entry.name}</button>)}
        </div>
        <button className="icon" disabled={!sequence.length} onClick={()=>change()} aria-label="Undo last sound"><Undo2/></button>
      </div>
      <div className="booth-pads" role="group" aria-label={name+' sound pads'}>{pads.map(pad=>
        <button key={pad} disabled={sequence.length>=5} onClick={()=>change(pad)}>{pad}</button>)}</div>
      <strong className="booth-order" aria-live="polite">{sequence.length?sequence.join(' · '):'Tap up to five sounds'}</strong>
    </div>:!take?<div className="booth-start">
      {access?<><p>Record a sound for this scene. Listen back before sharing.</p>
        <button className="primary" disabled={busy} onClick={()=>record(save)}><Mic/>Record 3 seconds</button>
      </>:<p>The mic needs a secure connection and a compatible browser. Use the pads to make a sound.</p>}
      <button className={access?'secondary':'primary'} onClick={()=>mix(true)}><Grid2x2/>Use sound pads</button>
    </div>:null}
    {problem&&<p className="form-error" role="alert">{problem}</p>}
    {!meter&&clip&&<>
      <div className="booth-monitor">
        <button className="booth-monitor-play" onClick={()=>{
          if(!enabled)sound.toggle()
          else if(playing===0)stop()
          else void play([clip])
        }}>
          {!enabled?<><Volume2/>Enable sound</>:playing===0?<><Square/>Stop</>:<><Play/>Preview</>}
          <Wave key={effect} clip={clip} active={playing===0}/>
        </button>
        <div className="booth-fx" role="group" aria-label="Sound effect">
          {effects.map(fx=><button key={fx} aria-pressed={fx===effect} onClick={()=>{apply(fx);void play([transform(raw,fx)])}}>{fx}</button>)}
        </div>
      </div>
      <p className="booth-consent">{room.practice?'This sample stays in practice.':'Share only with permission. Everyone hears your clip. Names appear after voting.'}</p>
      <button className="primary" onClick={()=>send(clip)} disabled={busy}><Send/>{room.practice?'Share sample':'Share with room'}</button>
    </>}
    {!meter&&<div className="booth-actions">
      {(clip||mixing&&!room.practice)&&<button className="text-button" onClick={reset} disabled={busy}>
        {clip?<><RotateCcw/>Start over</>:<><X/>Back</>}</button>}
      <button className="text-button" disabled={busy} onClick={()=>send('pass')}>Pass and still vote</button>
    </div>}
  </section>
}

function usePlayhead(room:Room,socket:Socket|undefined,playing?:number){
  const [cue,highlight]=useState<number>()
  const control=(room.me==='host'||room.hosting)&&!room.display
  const {gameInstance:instance,round,pausedMs}=room
  useEffect(()=>{
    if(!socket||pausedMs)return
    if(control){
      if(playing===undefined)return
      const emit=(index:number)=>socket.volatile.emit('sound:cue',{instance,round,index})
      emit(playing)
      return ()=>{emit(-1)}
    }
    let timer:number
    function receive(event:{instance:string;round:number;index:number}){
      if(event.instance!==instance||event.round!==round)return
      clearTimeout(timer)
      highlight(event.index>=0?event.index:undefined)
      timer=window.setTimeout(()=>highlight(undefined),3450)
    }
    socket.on('sound:cue',receive)
    return ()=>{clearTimeout(timer);highlight(undefined);socket.off('sound:cue',receive)}
  },[socket,control,playing,pausedMs,instance,round])
  return playing??cue
}

function Ballot({room,busy,action,socket}:LiveProps){
  const {media,retry}=useAlbum(room,socket)
  const {playing,play,stop,problem,enabled}=useBooth(!!room.pausedMs)
  const listening=usePlayhead(room,socket,playing)
  const {entries,mine,samples}=room.booth!
  const clips=samples??media
  const reveal=room.phase==='reveal'
  const host=room.me==='host'
  const onlyMine=entries.length===1&&mine===0
  const canVote=!reveal&&!host&&room.answer===undefined&&!onlyMine
  const high=Math.max(0,...entries.map(e=>e.votes??0))
  function vote(value:number|'pass'){
    stop()
    action({type:'answer',round:room.round,stage:'vote',value})
  }
  if(!entries.length)return <Hint label="No clips this round. Try the next scene."/>
  if(!clips)return <div role="status">{clips===null?<><p>Couldn’t load the clips.</p>
    <button className="secondary" onClick={retry}>Try again</button></>:'Loading clips…'}</div>
  const message=reveal?'':host?'Vote on your phone.':onlyMine?'Yours was the only clip. The others can vote.':
    room.answer==='pass'?'You passed on voting.':canVote?'Listen, then vote for another player’s clip.':'Vote locked in'
  return <div className="booth-ballot">
    <div className="booth-transport">
      {room.display?<span><Volume2/>{listening==null?'Listen on the host’s device':'Playing clip '+(listening+1)}</span>:
        !enabled?<button className="secondary" onClick={()=>sound.toggle()}><Volume2/>Enable sound</button>:
        <button className="secondary" onClick={()=>playing!=null?stop():play(clips)}>
          {playing!=null?<><Square/>Stop · Clip {playing+1}</>:<><Play/>Play all</>}
        </button>}
      {message&&<span role="status">{message}</span>}
    </div>
    {problem&&<p className="form-error" role="alert">{problem}</p>}
    <div className={'booth-list'+(entries.length>6?' many':'')}>
      {entries.map(({author,votes=0},i)=>{
        const owner=reveal&&room.players.find(p=>p.id===author)
        const best=reveal&&high>0&&votes===high
        const picked=room.answer===i
        return <div key={i} className={'booth-entry'+(listening===i?' listening':'')+(best?' best':'')+(picked?' picked':'')}>
          <button className="booth-listen" disabled={room.display||!enabled}
            aria-label={(playing===i?'Stop':'Play')+' clip '+(i+1)+(owner?' by '+owner.name:'')}
            onClick={()=>playing===i?stop():play([clips[i]],i)}>
            <span className="booth-number">{i+1}</span>
            {!room.display&&(playing===i?<Square/>:<Play/>)}
            {owner?<Face player={owner} small/>:<Wave clip={clips[i]} active={listening===i}/>}
          </button>
          {reveal?<span className="booth-result">{best&&<Crown aria-label="Winner"/>}{votes}<Users aria-label="votes"/></span>:
            picked?<CheckCircle2 aria-label="Your vote"/>:i===mine?<span className="booth-own">Yours</span>:
            canVote&&<button className="booth-vote" aria-label={'Vote for clip '+(i+1)} disabled={busy} onClick={()=>vote(i)}>Vote</button>}
        </div>
      })}
    </div>
    {canVote&&<button className="text-button" onClick={()=>vote('pass')} disabled={busy}>Skip vote</button>}
  </div>
}

export default function SoundBooth(props:LiveProps){
  const {room}=props
  const writing=room.stage==='write'&&room.phase!=='reveal'
  return <section className="sound-booth">
    <Prompt title={room.prompt} caption={writing?'Make this sound':room.phase==='reveal'?'Behind the sounds':'Pick the best take'}/>
    {!writing?<Ballot {...props}/>:room.me==='host'?<>
      <p className="lead">Use the mic or sound pads on your phone. You have three seconds per take.</p>
      <Responses room={room}/>
    </>:room.answer!==undefined?<><Hint label={room.answer==='pass'?'You passed':'Clip shared'} positive/>
      <p className="phone-help">Waiting for the others. Get ready to vote.</p></>:<Recorder {...props}/>}
  </section>
}
