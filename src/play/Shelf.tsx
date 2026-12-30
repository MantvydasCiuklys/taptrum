import {useState} from 'react'
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Check,CheckCircle2,Search,Smartphone,Sparkles,X} from 'lucide-react'
import {itemArt,objectLabel} from '../../shared/shelf.mjs'
import {Face,type Props} from '../players'
import type {ShelfQuestion} from '../protocol'
import {Responses} from './Responses'
import {Hint} from './controls'
import './shelf.css'

const positions=Array.from({length:9},(_,i)=>i+1)
const arrows={above:ArrowUp,below:ArrowDown,'to the left of':ArrowLeft,'to the right of':ArrowRight}

function ItemArt({id,fallback=false}:{id:string;fallback?:boolean}){
  const [loaded,show]=useState('')
  // The numbered spaces remain playable even on a slow connection.
  return <span className="shelf-art" aria-hidden="true">
    {fallback&&loaded!==id&&<span>{objectLabel(id)}</span>}
    <img key={id} src={itemArt(id)} alt="" draggable={false}
      onLoad={()=>show(id)} onError={()=>show('')} hidden={loaded!==id}/>
  </span>
}

function Cabinet({items,highlight}:{items:string[];highlight?:number}){
  return <ol className="shelf-cabinet" aria-label="Shelf">
    {items.map((id,i)=>
      <li key={id} className={'shelf-space'+(i===highlight?' found':'')}
        aria-label={'Space '+(i+1)+', '+objectLabel(id)+(i===highlight?', correct answer':'')}>
        <b>{i+1}</b>
        <ItemArt id={id} fallback/>
      </li>)}
  </ol>
}

function CheckPhones({room}:Pick<Props,'room'>){
  const solo=room.players.filter(p=>!p.left&&!p.resting).length===1
  return <div className="shelf-wait">
    <Smartphone aria-hidden="true"/>
    <h1>{solo?'Check your phone':'Check your phones'}</h1>
    <p>{solo?'Think back to the shelf and tap your answer.':
      'Everyone has a different question. Talk it over, then tap your answer.'}</p>
    <Responses room={room}/>
  </div>
}

function relation(direction:ShelfQuestion['direction']){
  return direction==='above'||direction==='below'?'directly '+direction:direction
}

function Question({question}:{question:ShelfQuestion}){
  const {kind,space,item,direction}=question
  const Arrow=direction&&arrows[direction]
  const label=item&&objectLabel(item).toLowerCase()
  return <header className="shelf-question">
    <div className="shelf-cue" aria-hidden="true">
      {item?<ItemArt id={item}/>:space?<div className="shelf-map">
        {positions.map(n=>n===space?<b key={n}>{space}</b>:<i key={n}/>)}
      </div>:<Search/>}
      {Arrow&&<span className="shelf-arrow"><Arrow/></span>}
    </div>
    <h1>
      {kind==='locate'?<>Which space held the <em>{label}</em>?</>:
        kind==='name'?<>What was in <em>space {space}</em>?</>:
        kind==='neighbor'?<>What sat <em>{relation(direction)}</em> the {label}?</>:
        <>Which item was <em>missing</em> from the shelf?</>}
    </h1>
  </header>
}

function Answer({room,action,busy}:Props){
  const question=room.shelf?.question
  if(!question)return <Hint label="Join in on the next shelf."/>
  const locate=question.kind==='locate'
  const submitted=typeof room.answer==='number'
  const choices=locate?positions.map(String):question.choices??[]
  return <div className="shelf-vote">
    <Question question={question}/>
    <div className={locate?'shelf-cabinet shelf-blank':'shelf-options'}
      role="group" aria-label={locate?'Choose a space':'Choose an item'}>
      {choices.map((value,i)=>{
        const picked=room.answer===i
        return <button key={value} className={'shelf-option'+(picked?' selected':'')}
          aria-label={locate?'Space '+value:objectLabel(value)} aria-pressed={picked}
          disabled={busy||submitted} onClick={()=>action({type:'answer',round:room.round,value:i})}>
          {locate?<b>{value}</b>:<><ItemArt id={value}/><span>{objectLabel(value)}</span></>}
          {picked&&<Check aria-hidden="true"/>}
        </button>
      })}
    </div>
    <p className={'shelf-action'+(submitted?' sent':'')} role="status">
      {submitted?<><CheckCircle2/>Answer locked in</>:locate?'Tap a space to lock it in.':'Tap an item to lock it in.'}
    </p>
  </div>
}

function Solution({question,answer}:{question:ShelfQuestion;answer?:number|string}){
  const {kind,space,item,correct,choices,direction}=question
  if(correct===undefined)return null
  const locate=kind==='locate'
  const target=locate?item!:choices![correct]
  const label=objectLabel(target).toLowerCase()
  const picked=typeof answer==='number'
  const right=answer===correct
  return <div className="shelf-solution" role="status">
    <ItemArt id={target}/>
    <div>
      <h1>{locate||kind==='name'?<>Space {locate?correct+1:space} held the {label}.</>:
        kind==='missing'?<>The missing item was the {label}.</>:
        <>The {label} sat {relation(direction)} the {objectLabel(item!).toLowerCase()}.</>}</h1>
      {right?<p className="right"><CheckCircle2/>You got it!</p>:
        <p>{picked?'You picked '+(locate?'space '+(answer+1):'the '+objectLabel(choices![answer]).toLowerCase())+'.':
          'No answer this time.'}</p>}
    </div>
  </div>
}

function Reveal({room}:Pick<Props,'room'>){
  const {items=[],question,hits=0,count=0,team}=room.shelf!
  const perfect=count>0&&hits===count
  const personal=room.me!=='host'&&question?.correct!==undefined
  const highlight=personal?question.kind==='locate'?question.correct:
    items.indexOf(question.choices![question.correct!]):undefined
  const total=count?hits+' of '+count+' correct':'No answers this round'
  return <div className="shelf-reveal">
    {personal?<Solution question={question} answer={room.answer}/>:
      <h1 className="shelf-title">{perfect?<><Sparkles/>Perfect round! <span>{total}</span></>:total}</h1>}
    <div className="shelf-recap">
    <Cabinet items={items} highlight={highlight}/>
    {room.me==='host'&&!!team?.length&&<div className="shelf-team">
      {team.map(({id,item,right,picked})=>{
        const player=room.players.find(p=>p.id===id)
        return player&&<div key={id} className={right?'right':''}>
          <Face player={player} small/>
          {!right&&<small>{picked===undefined?'No answer':typeof picked==='number'?'Said space '+picked:'Said '+objectLabel(picked).toLowerCase()}</small>}
          <ItemArt id={item}/>
          {right?<CheckCircle2 aria-label={'Remembered the '+objectLabel(item).toLowerCase()}/>:
            <X aria-label={'Missed the '+objectLabel(item).toLowerCase()}/>}
        </div>
      })}
    </div>}
    </div>
    {personal&&<p className={'shelf-tally'+(perfect?' perfect':'')}>
      {perfect?<><Sparkles/>Perfect round! · </>:'Team · '}{total}
    </p>}
  </div>
}

export default function Shelf(props:Props){
  const {room}=props
  return <section className="shelf-stage">
    {room.phase==='reveal'?<Reveal room={room}/>:room.stage==='study'?<>
      <h1 className="shelf-title">Remember what goes where</h1>
      <Cabinet items={room.shelf?.items??[]}/>
    </>:room.me==='host'?<CheckPhones room={room}/>:<Answer {...props}/>}
  </section>
}
