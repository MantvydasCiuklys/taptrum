import {useEffect,useState} from 'react'
import {ArrowRight,AudioLines,Check,CheckCheck,Mic,Plus,SkipForward,Trophy,X} from 'lucide-react'
import {Face,type Props} from '../players'
import type {Crossing,Room} from '../protocol'
import './cross.css'

type View={room:Room}
const names=['Coral','Blue']
const theme=(side:number)=>side===0?'cross-coral':'cross-blue'
const row=(slot:number)=>Math.floor(slot/3)
const col=(slot:number)=>slot%3
const score=(game:Crossing,side:number)=>game.board.filter(square=>square===side).length
const squares=(count:number)=>count+(count===1?' square':' squares')

function Mark({side}:{side:number}){
  return <span className={'cross-mark '+theme(side)} aria-hidden="true"/>
}

function Person({room,id}:{room:Room;id:string}){
  const game=room.cross!
  const side=game.sides.findIndex(members=>members.includes(id))
  return <bdi className={theme(side)}>{room.players.find(player=>player.id===id)?.name??names[side]}</bdi>
}

function Team({room,side,final=false}:View&{side:number;final?:boolean}){
  const game=room.cross!
  const ids=game.sides[side]
  const active=side===(final?game.winner:game.team)
  const count=score(game,side)
  return <section className={'cross-team '+theme(side)+(active?' current':'')}>
    <h2>
      <Mark side={side}/>{names[side]}
      {ids.includes(room.me)&&<small>You</small>}
      <b role="img" aria-label={squares(count)}>{count}</b>
    </h2>
    <div className="cross-members">
      {ids.map(id=>{
        const player=room.players.find(p=>p.id===id)
        if(!player)return null
        const speaking=!final&&game.speaker===id
        const judging=!final&&game.judge===id
        return <div key={id}>
          <Face player={player} small me={room.me}/>
          {speaking&&<Mic aria-label="Speaker"/>}
          {judging&&<CheckCheck aria-label="Judge"/>}
        </div>
      })}
    </div>
  </section>
}

function WordPair({game,slot}:{game:Crossing;slot:number}){
  return <span className="cross-pair">
    <bdi>{game.letters[col(slot)]}</bdi>
    <span aria-hidden="true">×</span>
    <bdi>{game.categories[row(slot)]}</bdi>
  </span>
}

function Turn({room}:View){
  const game=room.cross!
  const {speaker,judge,slot,team}=game
  const host=room.me==='host'
  const mine=room.me===speaker
  const helping=game.sides[team].includes(room.me)
  const who=<Person room={room} id={speaker}/>
  if(slot===undefined)return <header className="cross-turn">
    <h1>{mine?'Pick an open square':host?<>{who}, pick a square</>:<>{who} is choosing</>}</h1>
    <p>{mine?'Then say a new word that fits the letter and category.':
      host?'Tap on your phone. Your team can help with the word.':
      room.me===judge?'You’ll judge their word.':
      helping?'Help your teammate think of a word.':'Your team plays next.'}</p>
  </header>
  return <header className="cross-turn">
    <h1><WordPair game={game} slot={slot}/></h1>
    <p>{mine?<>Say a new word starting with <bdi>{game.letters[col(slot)]}</bdi>.</>:
      room.me===judge?<>Did {who} say a new word that fits?</>:
      host?<>{who}, say a new word starting with <bdi>{game.letters[col(slot)]}</bdi>.</>:
      helping?<>Help {who} think of a word.</>:<>{who} is up. Listen for a matching word.</>}</p>
  </header>
}

// The SVG spans the centers of the four corner cells. Its coordinates
// follow the same row-major convention as the nine board positions.
function Streak({line}:{line:number[]}){
  const [a,,b]=line
  return <svg className="cross-streak" viewBox="0 0 2 2" preserveAspectRatio="none" aria-hidden="true">
    <line x1={col(a)} y1={row(a)} x2={col(b)} y2={row(b)}
      pathLength="1" stroke="currentColor" strokeWidth=".086" strokeLinecap="round"/>
  </svg>
}

type BoardProps={game:Crossing;pick?:(slot:number)=>void;busy?:boolean;final?:boolean}

function Board({game,pick,busy,final=false}:BoardProps){
  const {board,categories,letters,line,last}=game
  const selected=final?undefined:game.slot
  return <div className="cross-board">
    <div className="cross-field" role="group" aria-label="Word grid">
      <div className="cross-axis">Starts with <ArrowRight/></div>
      <div className="cross-letters" aria-hidden="true">
        {letters.map((letter,i)=>
          <bdi key={i} className={selected!==undefined&&col(selected)===i?'lit':''}>{letter}</bdi>)}
      </div>
      <div className="cross-categories" aria-hidden="true">
        {categories.map((name,i)=>
          <bdi key={i} className={(selected!==undefined&&row(selected)===i?'lit ':'')+([...name].length>15?'long':'')}>{name}</bdi>)}
      </div>
      <div className="cross-squares">
        {board.map((owner,i)=>{
          const pair=categories[row(i)]+' starting with '+letters[col(i)]
          const pending=selected===i
          const won=final&&line?.includes(i)
          const recent=!final&&selected===undefined&&last?.slot===i
          if(pick&&owner===-1)return <button key={i} className="cross-square"
            aria-label={'Pick '+pair} disabled={busy} onClick={()=>pick(i)}>
            <Plus aria-hidden="true"/>
          </button>
          const state=owner>=0?names[owner]+(won?', winning line':''):pending?'selected':'open'
          const style='cross-square'+(owner>=0?' claimed '+theme(owner):pending?' pending':'')+
            (won?' winner':'')+(recent&&last?.accepted?' recent':'')
          return <div className={style} key={i} role="img" aria-label={pair+', '+state}>
            {owner>=0?<Mark side={owner}/>:pending?<AudioLines/>:<i/>}
          </div>
        })}
        {final&&line?.length===3&&<Streak line={line}/>}
      </div>
    </div>
  </div>
}

function Previous({game}:{game:Crossing}){
  const last=game.last
  if(!last)return <p>Three in a row wins.</p>
  return <p className={'cross-last '+theme(last.team)} role="status">
    <span><Mark side={last.team}/>{names[last.team]}</span>
    {last.accepted?' claimed ':last.slot===undefined?' passed.':' passed on '}
    {last.slot!==undefined&&<WordPair game={game} slot={last.slot}/>}
  </p>
}

function Controls({room,busy,action}:Props){
  const game=room.cross!
  const {speaker,judge}=game
  const host=room.me==='host'
  // The judge often speaks next, and a second tap on "Yes" would land here.
  const [fresh,settle]=useState(true)
  useEffect(()=>{
    settle(true)
    const timer=window.setTimeout(()=>settle(false),900)
    return ()=>window.clearTimeout(timer)
  },[room.round,room.stage])
  const pass=<button className="secondary" disabled={busy||fresh}
    onClick={()=>action({type:'cross',round:room.round,op:'pass',slot:game.slot})}><SkipForward/>Pass</button>
  if(room.stage==='pick')return <div className="cross-foot">
    <Previous game={game}/>
    {room.me===speaker&&pass}
  </div>
  const accept=<button className="secondary" disabled={busy}
    onClick={()=>action({type:'cross',round:room.round,op:'accept',slot:game.slot})}><Check/>Accept word</button>
  if(room.me===judge)return <div className="cross-foot"><div className="cross-choice">
    <button className="secondary" disabled={busy}
      onClick={()=>action({type:'cross',round:room.round,op:'pass',slot:game.slot})}><X/>No, next team</button>
    <button className="primary" disabled={busy}
      onClick={()=>action({type:'cross',round:room.round,op:'accept',slot:game.slot})}><Check/>Yes, it fits</button>
  </div></div>
  return <div className="cross-foot">
    <p><Person room={room} id={judge}/> checks the word.</p>
    {host&&!room.practice&&accept}
  </div>
}

export function CrossResult({room}:View){
  const game=room.cross!
  const winner=game.winner??-1
  const count=score(game,winner===-1?0:winner)
  return <section className="cross-stage cross-result">
    <div className={'cross-layout '+(winner===-1?'':theme(winner))}>
      <header className="cross-turn">
        <h1>{winner===-1?'It’s a tie!':<><Trophy/>{names[winner]} wins!</>}</h1>
        <p>{game.line?'Three in a row':squares(count)+(winner===-1?' each':' to '+score(game,1-winner))}</p>
      </header>
      <Team room={room} side={0} final/>
      <Board game={game} final/>
      <Team room={room} side={1} final/>
    </div>
  </section>
}

export default function Cross(props:Props){
  const {room,busy,action}=props
  const game=room.cross
  if(!game)return null
  if(room.phase==='reveal'||room.phase==='final')return <CrossResult room={room}/>
  const choosing=room.me===game.speaker&&room.stage==='pick'
  function pick(slot:number){
    action({type:'cross',round:room.round,op:'pick',slot})
  }
  return <section className="cross-stage">
    <div className={'cross-layout '+theme(game.team)}>
      <Turn room={room}/>
      <Team room={room} side={0}/>
      <Board game={game} pick={choosing?pick:undefined} busy={busy}/>
      <Team room={room} side={1}/>
      <Controls {...props}/>
    </div>
  </section>
}
