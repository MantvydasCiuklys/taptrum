import {canRevote} from '../../shared/votes.mjs'
import {Check, CheckCircle2, Users, X} from 'lucide-react'
import {useLayoutEffect,useRef} from 'react'
import {Face, Voters, type Props} from '../players'
import {difficultyLabels} from '../quizLevels'
import {Hint, Prompt} from './controls'
import {hidesStandings} from '../finale'
import {lastWord} from './round'
import {useReadTrivia} from './useReadTrivia'
import {QuizArt} from './QuizArt'
import './trivia.css'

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
      const widest=(parts:string[])=>Math.max(...parts.map(s=>context.measureText(s).width/100))
      grid.style.setProperty('--answer-width',String(widest(key.split('\n'))))
      // On phones, let phrases wrap at spaces before moving the vote count.
      grid.style.setProperty('--answer-word',String(widest(key.split(/\s+/))))
    }
    measure()
    if(document.fonts.status==='loading')void document.fonts.ready.then(measure)
  },[key])
  return ref
}

// Scores already include this round's points at reveal. Comparing them
// with score minus gain also works when a phone reconnects mid-game.
function quizMoment(room:Props['room'],counts:number[],total:number){
  if(room.correct==null)return
  const {players,me,correct,answers}=room
  const right=counts[correct]
  if(!total)return 'No answers this round.'
  if(players.length===1)return right?'Got it!':undefined
  if(total>=3&&right===1){
    const only=players.find(p=>answers?.[p.id]===correct)
    if(only)return only.id===me?'Only you got it!':'Only '+only.name+' got it!'
  }
  if(room.round>1&&!room.practice&&!hidesStandings(room)){
    const high=Math.max(...players.map(p=>p.score))
    const leaders=players.filter(p=>p.score===high)
    const player=players.find(p=>p.id===me)
    if(player&&player.gain>0){
      const before=players.filter(p=>p.score-p.gain>player.score-player.gain).length
      const now=players.filter(p=>p.score>player.score).length
      if(before>now){
        if(!now)return leaders.length===1?'You took the lead!':'You’re tied for first!'
        return 'You climbed '+(before-now)+(before-now===1?' place!':' places!')
      }
    }
    const leader=leaders[0]
    if(leaders.length===1&&!leader.left&&players.some(p=>p.score-p.gain>leader.score-leader.gain)){
      return leader.name+' took the lead!'
    }
  }
  if(right===players.length)return 'Everyone got it!'
  if(!right&&total===players.length&&counts.includes(total))return 'Everyone fell for the same answer!'
  if(!right&&total>=3)return 'That one stumped the room!'
  if(total>=2)return right+' of '+total+' answers correct.'
}

export default function Choices({room,busy,action}:Props){
  useReadTrivia(room)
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
  const prompt = hidden?room.closeWords?'Who had the odd word?':room.duo?'Can you catch either imposter?':'Who is the imposter?':room.prompt
  const level=room.questionDifficulty
  const label=level?[room.replacement&&'Replacement',room.category,room.difficulty==='adaptive'&&'Adaptive',difficultyLabels[level]].filter(Boolean).join(' · '):room.category
  const headline=quiz&&reveal?quizMoment(room,counts,total):undefined
  // Who chose what is half the fun, but ballots about a person stay secret.
  const faces=reveal&&(room.game==='dilemma'&&!room.debate||quiz&&host)
  const picked = room.answer!==undefined
  const locked = reveal||picked
  const revote = picked&&!reveal&&canRevote(room.game,room.stage)
  const bluffers=room.duo?'Imposters':'Imposter'
  const title = poll&&!hidden&&reveal&&winners===1?lastWord(room.players[counts.indexOf(most)].name):
    hidden&&reveal?(!total?'No votes this round':bluffers+(room.lastGuess?.right?' stole the round':room.caught?' caught':' escaped')):prompt

  return <>
    {quiz&&room.quizArt?<div className="question illustrated">
      <QuizArt id={room.quizArt}/>
      <div><strong className="kicker">{label}</strong><h1>{title}</h1></div>
    </div>:<Prompt title={title} caption={quiz?label:room.game==='dilemma'?reveal?'The room has spoken':'Choose one':poll&&!hidden&&reveal&&winners===1?prompt:hidden&&!reveal?'Secret vote':undefined}/>}
    {hidden&&reveal&&(room.oddWord?<div className={'word-pair-result'+
      ([room.oddWord,room.word].some(text=>text&&/\S{12}/u.test(text))?' long-pair':'')}>
      <div><span>Group word</span><strong>{room.word}</strong></div>
      <div><span>{room.players.find(p=>p.id===room.imposter)?.name} · Imposter</span><strong>{room.oddWord}</strong></div>
    </div>:<div className="secret-reveal">
      <span>{bluffers} <b>{room.players.filter(p=>p.id===room.imposter||p.id===room.accomplice).map(p=>p.name).join(' & ')}</b></span>
      <span>Secret word <b>{room.word}</b></span>
    </div>)}
    <div ref={grid} className={poll?'poll-grid':quiz?'quiz-grid trivia-options':'quiz-grid'}>
      {choices.map((option,i)=>{
        const value = typeof option==='string'?i:option.id
        const mine = room.answer===value
        const masked=hidden&&room.me===value
        const winner=reveal && (quiz?room.correct===value:hidden?value===room.imposter||value===room.accomplice:most>0&&counts[i]===most)
        const rank=winner?' winner':(locked&&!mine&&!revote?' faded':'')
        const amount=total?counts[i]*100/total:0
        return <button key={value} aria-pressed={host||reveal?undefined:mine} className={(poll?'vote':'choice')+rank+(mine?' picked':'')+(quiz&&reveal&&mine&&!winner?' missed':'')}
          aria-label={quiz&&reveal?['ABCD'[i],option,winner&&'Correct answer',mine&&'Your pick',
            counts[i]+(counts[i]===1?' player':' players')].filter(Boolean).join(', '):undefined}
          disabled={host || (locked&&!(revote&&!mine)) || busy || masked || (!hidden&&typeof option!=='string'&&!option.connected)}
          onClick={()=>action({type:'answer',round:room.round,stage:room.stage,value})}>
          {reveal&&!quiz&&<i className="vote-meter" style={{width:amount+'%'}}/>}
          {reveal&&quiz&&total>1&&<span className="trivia-tally" aria-hidden="true"><i style={{width:amount+'%'}}/></span>}
          {typeof option==='string'?<><span className="letter">{'ABCD'[i]}</span><span className="choice-label"><span>{option}</span></span></>:<Face player={option} small/>}
          {masked&&!reveal&&!room.practice&&<span className="tiny-label">You</span>}
          {faces&&<Voters room={room} value={value}/>}
          {reveal&&<span className="votes">
            {winner&&!hidden&&<CheckCircle2/>}
            {hidden&&winner&&<span className="hidden-badge">Imposter</span>}
            {counts[i]} <Users/>
          </span>}
          {!reveal&&mine&&<Check className="chosen"/>}
          {mine&&reveal&&<span className="your-choice">
            {quiz&&!winner&&<X className="miss" aria-hidden="true"/>}Your pick
          </span>}
        </button>
      })}
    </div>
    {quiz&&<div role="status" className="trivia-announcement">
      {reveal&&room.correct!=null&&'Correct answer, '+choices[room.correct]+'. '+(headline??'')}
    </div>}
    {reveal&&quiz&&<p className="fact">{headline&&<strong className="quiz-highlight">{headline} </strong>}{room.fact}</p>}
    {reveal&&!quiz&&!hidden&&<p className="fact">{most===0?'No votes this round.':winners>1?'It’s a tie. Everyone who voted for a top pick scores 500.':poll?'Everyone who picked '+lastWord(room.players[counts.indexOf(most)].name)+' scores 500.':Math.round(most*100/total)+'% chose option '+('AB'[counts.indexOf(most)])+'. They score 500 each.'}</p>}
    {!reveal&&(room.game==='vault'?
      <Hint label={picked?'Answer locked in. Keep it secret.':'Answer privately. Next, decide whose answer to trust.'} positive={picked}/>:
      host?<Hint label={poll?'Vote on your phone':quiz?'Pick an answer on your phone':'Choose on your phone. The bigger side scores.'}/>:
      busy&&!picked?<Hint label="One moment…"/>:
      offlineSuspect&&!picked?<Hint label="Tap a speaker to vote. Offline speakers still count."/>:
      <Hint label={picked?quiz?'Answer locked in':revote?'You voted. You can still change it.':'Vote locked in':poll?'Tap a player to vote':quiz?'Tap an answer':'Tap an option to vote'} positive={picked}/>)}
  </>
}
