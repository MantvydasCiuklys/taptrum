import {Layers} from 'lucide-react'
import type {Room} from './protocol'
import type {CustomPack, QuizCard} from './customData'
import {questionKey} from '../shared/custom.mjs'
import {freshParty,specialistRisk} from './quizLevels'

// The host and the remote can see the remaining count. Only the editor
// has the card texts needed to preview how changes affect that count.
export function leftInPack(previous?:CustomPack, next?:CustomPack|null){
  if(!next)return 0
  if(next===previous)return next.remaining??next.count
  if(!previous?.cards||!previous.used||!next.cards)return next.count
  const seen=new Set(previous.used.map(i=>questionKey((previous.cards![i] as QuizCard).question)))
  return next.cards.filter(card=>!seen.has(questionKey((card as QuizCard).question))).length
}

export function replayPack(room:Room){
  return room.game==='quiz'&&room.custom?.mode==='only'&&room.custom.remaining===0
}

const count=(n:number)=>n.toLocaleString()+(n===1?' question':' questions')
const fresh=(n:number)=>n.toLocaleString()+(n===1?' new question':' new questions')

// Both trivia games draw from the same host history, although they may
// have different topics. Never send a guest a list of upcoming cards.
export function QuizSupply({room,widen,change}:{room:Room;widen?:boolean;change?:(value:boolean)=>void}){
  const {deck,topics,custom}=room
  if((room.game!=='quiz'&&room.game!=='vault')||!deck)return null
  const left=custom?.remaining??custom?.count??0
  const level=room.difficulty&&room.difficulty!=='mixed'?room.difficulty+' ':''
  if(custom?.mode==='only'){
    if(!change)return <span className="supply-count">{left?fresh(left):'Pack complete'}</span>
    return <div className="quiz-supply"><p><Layers/>{left?
      count(left)+' left in your pack. Play again to continue.':
      'Pack complete. Replay to reshuffle all '+count(custom.count)+'.'}</p></div>
  }
  if(room.randomCategory && !custom){
    if(!change)return null
    return <div className="quiz-supply"><p><Layers/>Play again for {level}questions in a new random category.</p></div>
  }
  const selected=topics.length?deck.topics.filter(t=>topics.includes(t.name)):deck.topics
  const remaining=selected.reduce((sum,t)=>sum+t.fresh,0)
  const elsewhere=deck.fresh-remaining
  const builtIns=room.total-(custom?Math.min(custom.builtinNext?Math.floor(room.total/2):Math.ceil(room.total/2),left):0)
  const tight=remaining<builtIns
  const party=freshParty(selected)
  const specialists=!!topics.length&&!tight&&specialistRisk(selected,room.difficulty,builtIns)
  if(!custom&&remaining>=100&&!specialists)return null
  if(specialists&&!custom){
    const more=freshParty(deck.topics)-party
    const broad=room.widen&&more>0
    const warning=room.difficulty==='adaptive'?'Specialist questions possible':'Specialist questions ahead'
    if(!change)return <span className="supply-count">{broad?'Extra topics on':warning}</span>
    const subject=topics.length===1?topics[0]:'Your topics'
    if(!broad&&more>0)return <div className="quiz-supply">
      <label><input type="checkbox" checked={!!widen} onChange={e=>change(e.target.checked)}/>
        <span>Mix in other topics <small>{subject} · {warning}</small></span>
      </label>
    </div>
    return <div className="quiz-supply"><p><Layers/>{broad?'Other topics will fill in before specialist questions.':
      subject+' · '+warning}</p></div>
  }
  if(!change)return <span className="supply-count">{custom?left+' custom left':
    fresh(remaining)+(tight&&elsewhere>0&&room.widen?' + other topics':'')}</span>
  const more=tight&&elsewhere>0
  const offer=more&&room.widen===false
  return <div className="quiz-supply">
    {custom&&<p><Layers/>{left?count(left)+' left in your pack.':'Custom pack complete. Built-in questions will fill in.'}</p>}
    <p>{!custom&&<Layers/>}{!deck.fresh?'You’ve seen every '+level+'question. Recent ones sit out first.':
      remaining.toLocaleString()+' unseen '+(custom?'built-in ':'')+level+(remaining===1?'question':'questions')+(topics.length?' in your topics':' left')+(more&&room.widen?' · Other topics fill in':'')}</p>
    {offer&&<label><input type="checkbox" checked={!!widen} onChange={e=>change(e.target.checked)}/>
      <span>Use fresh questions from other topics too <small>{elsewhere.toLocaleString()} more available</small></span>
    </label>}
  </div>
}
