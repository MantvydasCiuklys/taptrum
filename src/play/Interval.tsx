import {GuessLine} from './GuessLine'
import {useEffect,useRef,useState} from 'react'
import {Fingerprint,Timer,Trophy} from 'lucide-react'
import {Face,type Props} from '../players'
import {Hint,Prompt} from './controls'
import {Responses} from './Responses'
import {useDisplayPages} from './useDisplayPages'

function difference(ms:number,target:number){
  const gap=Math.abs(ms-target)
  if(!gap)return 'Exact'
  return (gap<1000?gap+' ms':(gap/1000).toFixed(2)+' s')+(ms<target?' early':' late')
}

export default function Interval({room,action,busy}:Props){
  const start=useRef<{time:number;source:number|string}|null>(null)
  const [pressed,hold]=useState(false)
  const [slipped,slip]=useState(false)
  const target=room.targetMs??0
  const time=(target/1000).toFixed(1)+' seconds'
  const solo=room.players.length===1
  useEffect(()=>{
    function cancel(){
      start.current=null
      hold(false)
    }
    window.addEventListener('blur',cancel)
    return ()=>window.removeEventListener('blur',cancel)
  },[])
  const result=room.phase==='reveal'?room.players.map(player=>{
    const ms=room.answers?.[player.id]
    return {player,ms,diff:typeof ms==='number'?Math.abs(ms-target):Infinity}
  }).sort((a,b)=>a.diff-b.diff):[]
  const {visible,pages,index}=useDisplayPages(room,result,room.tvDistance?4:6,4200)
  if(room.phase==='reveal'){
    if(solo){
      const {ms,player}=result[0]
      return <div className="hold-result">
        <Prompt caption={'Target · '+time} title={typeof ms==='number'?difference(ms,target):'No hold recorded'}/>
        {typeof ms==='number'&&<p>{player.id===room.me?'You':player.name} held for <b>{(ms/1000).toFixed(3)} s</b></p>}
        <p>{player.gain===1000?'Within 0.10 seconds · Full points':
          player.gain?'Get within 0.10 seconds for full points.':'Finish within half a second to score.'}</p>
      </div>
    }
    return <>
      <Prompt title={time} caption={pages>1?'Target · Times '+(index+1)+' / '+pages:'Target'}/>
      {room.me==='host'&&<GuessLine answer={target} ends={['Too short','Too long']}
        scores={result.flatMap(({player,ms})=>typeof ms==='number'?[{p:player,n:ms}]:[])}/>}
      <div className="timing-results" data-paged={pages>1}>{visible.map(({player,ms})=>
        <div key={player.id} className={player.gain>=1000?'winner':''}>
          <Face player={player} small me={room.me}/>
          {typeof ms==='number'?<>
            <span>{(ms/1000).toFixed(3)}s</span>
            <strong>{difference(ms,target)}{player.gain>=1000&&<Trophy/>}</strong>
          </>:<span>Missed</span>}
        </div>)}</div>
    </>
  }
  if(room.me==='host')return <>
    <Timer className="gallery-symbol"/>
    <Prompt title={time} caption="Hold for"/>
    <p className="lead">Hold the button on your phone. Let go when you think you’ve hit the target.</p>
    <Responses room={room}/>
  </>
  const answered=room.answer!==undefined
  function begin(source:number|string,time:number){
    if(start.current||busy||answered)return
    start.current={source,time}
    hold(true)
  }
  function finish(source:number|string,time?:number){
    if(start.current?.source!==source)return
    const since=start.current.time
    start.current=null
    hold(false)
    if(time===undefined)return
    // A tap is a slip, not a guess. Every target is far longer.
    const brief=time-since<400
    slip(brief)
    if(!brief)action({type:'answer',round:room.round,value:Math.max(0,Math.round(time-since))})
  }
  return <div className="hold-game">
    <Prompt title={time} caption="Hold for"/>
    {answered?<Hint label="Time saved" positive/>:<>
      <button className={'press-pad'+(pressed?' holding':'')} aria-pressed={pressed} disabled={busy}
        onContextMenu={e=>e.preventDefault()}
        onPointerDown={e=>{
          if(e.button!==0||!e.isPrimary||pressed)return
          e.currentTarget.setPointerCapture(e.pointerId)
          begin(e.pointerId,e.timeStamp)
        }}
        onPointerUp={e=>finish(e.pointerId,e.timeStamp)}
        onPointerCancel={e=>finish(e.pointerId)}
        onLostPointerCapture={e=>finish(e.pointerId)}
        onBlur={()=>{
          // Tab can move the release to another element without blurring the window.
          const source=start.current?.source
          if(source===' '||source==='Enter')finish(source)
        }}
        onKeyDown={e=>{
          if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)begin(e.key,e.timeStamp)}
        }}
        onKeyUp={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();finish(e.key,e.timeStamp)}}}
        onClick={e=>{
          if(e.detail!==0)return
          if(pressed)finish('assist',e.timeStamp)
          else begin('assist',e.timeStamp)
        }}>
        <Fingerprint/>{pressed?'Release to stop':'Hold here'}
      </button>
      {slipped&&!pressed?<p className="phone-help too-short" role="alert">Too short. Press and hold the button.</p>:
        <p className="phone-help">{solo?'Release within 0.10 seconds of the target for full points.':'One try. Release when the time feels right.'}</p>}
    </>}
  </div>
}
