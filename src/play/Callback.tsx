import {Check,Hand,MessageCircle,RotateCcw} from 'lucide-react'
import {pictureName} from '../../shared/plot.mjs'
import {itemArt,objectLabel} from '../../shared/shelf.mjs'
import type {CallbackScene} from '../protocol'
import type {Props} from '../players'
import {callbackStart} from './callbackStarts'
import './callback.css'

type Choice=CallbackScene|{animal:string}

function Art({choice}:{choice:Choice}){
  return <span className="cb-art" aria-hidden="true">
    <img src={'/plot/'+choice.animal+'.svg'} alt="" draggable={false}/>
    {'item' in choice&&<img src={itemArt(choice.item)} alt="" draggable={false}/>}
  </span>
}

function Spotlight({scene}:{scene:CallbackScene}){
  return <div className="cb-spot">
    <Art choice={scene}/>
    <h1>{pictureName(scene.animal)} {scene.action}</h1>
  </div>
}

export default function Callback({room,busy,action}:Props){
  const {actor,mime,cue,choices,cover,result}=room.callback!
  const host=room.me==='host'
  const player=room.players.find(p=>p.id===actor)!
  const mine=room.players.find(p=>p.id===room.me)
  const picked=typeof room.answer==='number'?room.answer:undefined
  const send=(value:number|string)=>action({type:'answer',round:room.round,value})
  const icon=mime?<Hand aria-hidden="true"/>:<MessageCircle aria-hidden="true"/>
  const sameAnimal=!mime&&choices.every(c=>c.animal===choices[0].animal)
  if(result){
    const {correct,scene,votes}=result
    const hits=votes[correct],count=votes.reduce((sum,n)=>sum+n)
    const score=!count?'No guesses this turn':count===1?(hits?'One correct guess':'Nobody guessed it'):hits+' of '+count+' guessed it'
    const success=picked===undefined?hits*2>count:picked===correct
    const speaker=room.players.find(p=>p.id===result.speaker)
    const choice=picked!==undefined?choices[picked]:undefined
    const verdict=host||mine?.id===actor||!choice?score:
      picked===correct?'You got it!':'You picked '+(sameAnimal&&'action' in choice?'“'+choice.action+'”':pictureName(choice.animal))
    const handoff=room.round===room.total/2
    return <section className="callback cb-result">
      <strong className="cb-focus">{success?<Check aria-hidden="true"/>:<RotateCcw aria-hidden="true"/>}{verdict}</strong>
      <Spotlight scene={scene}/>
      {!mime&&(handoff?<p className="cb-transition"><Hand aria-hidden="true"/>Next, watch the mime and pick the animal.</p>:
        <p>Remember this scene for the mime round.</p>)}
      {host&&speaker&&<p>First clue by {speaker.name} · Mime by {player.name}</p>}
      {mime&&!host&&!room.practice&&picked!==undefined&&<p>{score}</p>}
    </section>
  }
  if(cue)return <section className="callback cb-cue">
    <strong className="cb-focus">{icon}{mime?'Mime the action':sameAnimal?'One animal, three actions':'Give one sentence'}</strong>
    <Spotlight scene={cue}/>
    {mime?<><p>Stay silent. Keep the animal secret.</p><p className="cb-tip">{cue.hint}</p></>:
      <><p>{sameAnimal?'Describe the action in one sentence':'Describe the scene'} without naming the <b>{pictureName(cue.animal).toLowerCase()}</b> or <b>{objectLabel(cue.item).toLowerCase()}</b>.</p>
        {!room.practice&&<p className="cb-starter">Try <b>“{callbackStart(room.gameInstance??room.code,room.round)}”</b></p>}</>}
  </section>
  const watching=mine?.eligible===false
  const prompt=mime?'Who did that?':sameAnimal?'Which action?':'Which scene?'
  return <section className={'callback cb-ballot'+(mime?' cb-recall':'')}>
    <strong className="cb-focus">{icon}
      <span>{room.practice&&actor==='you'?'Your friends are listening':player.left?player.name+' left':
        player.connected?(mime?'Watch ':'Listen to ')+player.name:player.name+' is offline'}</span>
    </strong>
    {cover?<button disabled={busy} className="primary cb-cover" onClick={()=>send('cover')}>Give the clue instead</button>:<h1>{prompt}</h1>}
    <div className="cb-options" role="group" aria-label={prompt}>
      {choices.map((choice,i)=>{
        const selected=picked===i
        const key='item' in choice?choice.item:choice.animal
        const body=<>
          <Art choice={choice}/>
          <span className="cb-caption">{pictureName(choice.animal)}{'action' in choice?' '+choice.action:''}</span>
          {selected&&<Check className="cb-tick" aria-hidden="true"/>}
        </>
        return host||watching?<div key={key}>{body}</div>:
          <button key={key} disabled={busy||picked!==undefined} aria-pressed={selected}
            onClick={()=>send(i)}>{body}</button>
      })}
    </div>
    <p role="status" className={picked!==undefined?'cb-confirm':''}>
      {picked!==undefined?'Guess locked in':watching?'A friend took over your clue.':
        host?(mime?'Pick the animal on your phone.':sameAnimal?'Same animal. Pick the action on your phone.':'Pick the scene on your phone.'):
          mime?'Tap the animal you remember.':sameAnimal?'Same animal. Tap the action you heard.':'Tap a scene to lock it in.'}
    </p>
  </section>
}
