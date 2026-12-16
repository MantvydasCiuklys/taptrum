import {Check, CheckCircle2, Users} from 'lucide-react'
import {useLayoutEffect,useRef} from 'react'
import {Face, type Props} from '../players'
import {difficultyLabels} from '../quizLevels'
import {Hint, Prompt} from './controls'

// Keep the same suspects in clue order even if their phones go offline.
export function speakersFor(room:Props['room']){
  return (room.speakers??[]).flatMap(id=>room.players.filter(p=>p.id===id))
}

// Measure the widest answer once per question. Its width in em lets CSS
// choose the column count before the votes arrive and after a phone rotates.
function useQuizWidth(options?:string[]){
  const ref=useRef<HTMLDivElement>(null)
  const key=options?.join('\n')
  useLayoutEffect(()=>{
    const grid=ref.current
    if(!grid||!key)return
    const context=document.createElement('canvas').getContext('2d')
    if(!context)return
    const measure=()=>{
      if(!grid.isConnected)return
      context.font='590 100px Inter, sans-serif'
      const units=Math.max(...key.split('\n').map(s=>context.measureText(s).width/100))
      grid.style.setProperty('--answer-width',String(units))
    }
    measure()
    if(document.fonts.status==='loading')void document.fonts.ready.then(measure)
  },[key])
  return ref
}

export default function Choices({room,busy,action}:Props){
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const quiz=room.game==='quiz'||room.game==='vault'
  const grid=useQuizWidth(quiz?room.choices:undefined)
  const poll=room.game==='likely'||room.game==='imposter'
  const hidden=room.game==='imposter'
  const nominees=hidden?speakersFor(room):room.players
  const choices=poll?nominees:room.choices!
  const offlineSuspect=hidden&&nominees.some(p=>!p.connected&&p.id!==room.me)
  const counts=choices.map((option,i)=>Object.values(room.answers??{}).filter(value=>value===(typeof option==='string'?i:option.id)).length)
  const total=counts.reduce((sum,n)=>sum+n,0)
  const most=Math.max(...counts)
  const winners=counts.filter(t=>most>0&&t===most).length
  const prompt = hidden?'Who is the imposter?':room.prompt
  const level=room.questionDifficulty
  const label=level?room.category+' · '+difficultyLabels[level]:room.category
  const right=room.correct==null?0:counts[room.correct]
  const only=quiz&&reveal&&right===1&&total>=3?
    room.players.find(p=>room.answers?.[p.id]===room.correct):undefined
  const headline=only?(only.id===room.me?'Only you got it!':'Only '+only.name+' got it!'):
    total>=3&&right===room.players.length?'Everyone got it!':
    total>=3&&total===room.players.length&&right===0&&most===total?'Everyone fell for the same answer!':null
  const picked = room.answer!==undefined
  const locked = reveal||picked
  const title = hidden&&reveal?(room.caught?'Imposter caught':'Imposter escaped'):prompt

  return <>
    <Prompt title={title} caption={quiz?label:room.game==='dilemma'?'Choose one':hidden&&!reveal?'Secret vote':undefined}/>
    {hidden&&reveal&&<div className="secret-reveal">
      <span>Imposter <b>{room.players.find(p=>p.id===room.imposter)?.name}</b></span>
      <span>Secret word <b>{room.word}</b></span>
    </div>}
    <div ref={grid} className={poll?'poll-grid':quiz?'quiz-grid trivia-options':'quiz-grid'}>
      {choices.map((option,i)=>{
        const value = typeof option==='string'?i:option.id
        const mine = room.answer===value
        const masked=hidden&&room.me===value
        const winner=reveal && (quiz?room.correct===value:hidden?value===room.imposter:most>0&&counts[i]===most)
        const rank=winner?' winner':(locked&&!mine?' faded':'')
        const amount=total?counts[i]*100/total:0
        return <button key={value} className={(poll?'vote':'choice')+rank+(mine?' picked':'')}
          disabled={host || locked || busy || masked || (!hidden&&typeof option!=='string'&&!option.connected)}
          onClick={()=>action({type:'answer',round:room.round,stage:room.stage,value})}>
          {reveal&&!quiz&&<i className="vote-meter" style={{width:amount+'%'}}/>}
          {typeof option==='string'?<><span className="letter">{'ABCD'[i]}</span><span className="choice-label"><span>{option}</span></span></>:<Face player={option} small/>}
          {masked&&!reveal&&<span className="tiny-label">You</span>}
          {reveal&&<span className="votes">
            {winner&&!hidden&&<CheckCircle2/>}
            {hidden&&winner&&<span className="hidden-badge">Imposter</span>}
            {counts[i]} <Users/>
          </span>}
          {!reveal&&mine&&<Check className="chosen"/>}
          {mine&&reveal&&<span className="your-choice">Your pick</span>}
        </button>
      })}
    </div>
    {reveal&&quiz&&<p className="fact">{headline&&<strong className="quiz-highlight">{headline} </strong>}{room.fact}</p>}
    {reveal&&!quiz&&!hidden&&<p className="fact">{most===0?'No votes this round.':winners>1?'It’s a tie. Every top pick counts.':poll?'The room picked '+room.players[counts.indexOf(most)].name+'.':Math.round(most*100/total)+'% chose option '+('AB'[counts.indexOf(most)])+'.'}</p>}
    {!reveal&&(room.game==='vault'?
      <Hint label={picked?'Answer locked. Keep it secret.':'Answer privately. Next, decide whose answer to trust.'} positive={picked}/>:
      host?<Hint label={poll?'Vote on your phone':quiz?'Pick an answer on your phone':'Make your choice on your phone'}/>:
      offlineSuspect&&!picked?<Hint label="Tap a speaker to vote. Offline speakers still count."/>:
      <Hint label={picked?quiz?'Answer locked in':'Vote locked in':poll?'Tap a player to vote':quiz?'Tap an answer':'Tap an option to vote'} positive={picked}/>)}
  </>
}
