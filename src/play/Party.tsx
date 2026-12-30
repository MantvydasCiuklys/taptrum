import {useDisplayPages} from './useDisplayPages'
import {useDraft} from './useDraft'
import {returnCloses,returnMovesOn,returnSends} from './returnKey'
import {useLastCall} from './useLastCall'
import {Check, CheckCircle2, LockKeyhole, Send, Users} from 'lucide-react'
import {Face, Voters, type Props} from '../players'
import {Prompt, Hint} from './controls'
import NumberPad from './NumberPad'
import FactIdea from './FactIdea'
import {phraseKey} from '../../shared/clues.mjs'
import './party.css'

import './answer-details.css'
import {Responses} from './Responses'
export {Responses}

function ReadRoom({room,busy,action}:Props){
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const raise=room.stage==='raise'
  const submitted=room.answer!==undefined
  const responses=room.respondents??0
  const total=room.correct??0
  const miss=(id:string)=>{
    const guess=room.answers?.[id]
    return typeof guess==='number'?Math.abs(guess-total):Infinity
  }
  // Questions from a custom pack can start any way they like.
  const have=/^have you\b/i.test(room.prompt)
  const send=(value:number)=>action({type:'answer',value,round:room.round})
  return <>
    <Prompt title={reveal||raise?room.prompt:'How many of the '+responses+' said yes?'}
      caption={reveal?'The result':raise?'Answer privately':'Make a prediction'}/>
    {reveal?room.correct!==undefined?<div className="split-reveal">
      <div className="tally"><strong>{total}</strong> of {responses} said yes</div>
      <div className="tally-pips">{Array.from({length:responses},(_,i)=><i key={i} className={i<total?'raised':''}/>)}</div>
      <p>Predictions</p>
      <div className="identity-list">{room.players.slice().sort((a,b)=>miss(a.id)-miss(b.id)).map(p=>
        <div key={p.id} className={miss(p.id)===0?'winner':miss(p.id)===1?'near':''}>
          <Face player={p} small me={room.me}/>
          <b>{room.answers?.[p.id]??'–'}{miss(p.id)<2&&<small>{miss(p.id)?'Close':'Exact'}</small>}</b>
        </div>)}</div>
    </div>:<Hint label="Round skipped. We need at least 3 answers to show a total."/>:raise?<>
      {!host&&!submitted&&<div className="binary">
        <button className="secondary" disabled={busy} onClick={()=>send(1)}>{have?'Yes, I have':'Yes'}</button>
        <button className="secondary" disabled={busy} onClick={()=>send(0)}>{have?'No, I haven’t':'No'}</button>
      </div>}
      {submitted?<Hint label="Answer locked in" positive/>:
        <p className="privacy"><LockKeyhole/>{host?'Answer on your phone. ':''}Only the total is shown, after 3 or more answers.</p>}
      {host&&<Responses room={room}/>}
      <p className="phone-help">Next, guess how many people said yes.</p>
    </>:<>
      <h2>{room.prompt}</h2>
      <p className="phone-help">If you answered, count yourself too.</p>
      {host?<Responses room={room}/>:<>
        <NumberPad count={responses+1} picked={room.answer} disabled={busy||submitted} choose={send}/>
        <Hint positive={submitted} label={submitted?'Prediction locked in':'Tap a number to predict'}/>
      </>}
    </>}
  </>
}

function Write({room,action,busy}:Props){
  const [draft,setDraft]=useDraft(room)
  // A second fact shares the saved draft, after a line break.
  const [text,second='']=draft.split('\n')
  const pair=!!room.secondFact
  const setText=(value:string)=>setDraft(value+(second&&'\n'+second))
  const setSecond=(value:string)=>setDraft(text+(value&&'\n'+value))
  const host=room.me==='host'
  const fact=room.game==='whosaid'
  const max=fact?100:80
  const caption=fact?host?'Share a fact':undefined:'Write a one-liner'
  const answered=room.answer!==undefined
  const value=text.trim()||(pair?second.trim():'')
  const extra=pair&&text.trim()?second.trim():''
  const duplicate=!!extra&&phraseKey(extra)===phraseKey(value)
  const send=()=>{
    if(!busy&&!answered&&value&&!duplicate)action({type:'answer',round:room.round,value,second:extra||undefined})
  }
  // A half-written fact is personal, so it stays on the phone.
  useLastCall(room,fact||answered,send)
  const help=fact?'Share only what you’re comfortable with. Leave your name out.':'Make it funny. The group will vote for their favorite reply.'
  return <>
    {(!fact||host||!answered)&&<Prompt title={room.prompt} caption={caption}/>}
    {host?<><p className="lead">Write on your phone. {help}</p><Responses room={room}/></>:
    answered?<><Hint label={fact?extra?'Facts sent':'Fact sent':'Reply sent'} positive/>
      <p className="phone-help">{fact?'Next, guess who wrote each fact.':'Next, everyone votes.'}</p></>:
    <form className={'write-entry'+(fact?' fact-entry':'')} onSubmit={e=>{
      e.preventDefault()
      send()
    }}>
      <p>{fact?'Leave out your name. Nothing is shared until you tap Send.':'The room votes next. When time runs out, we send what you have.'}</p>
      {fact&&<FactIdea/>}
      <textarea {...pair?returnMovesOn:fact?returnCloses:returnSends} value={text} onChange={e=>setText(e.target.value.replace(/\n+/g,' '))} rows={3}
        aria-label={fact?'Your fact':'Your reply'} maxLength={max} autoComplete="off"
        placeholder={fact?'I once…':'Your reply'}/>
      {pair&&<textarea {...returnCloses} value={second} onChange={e=>setSecond(e.target.value.replace(/\n+/g,' '))} rows={2}
        aria-label="A second fact" maxLength={max} autoComplete="off" placeholder="Add another (optional)"/>}
      {duplicate&&<p role="alert">Change one fact or leave the second blank.</p>}
      <div>
        {pair?<span className="fact-count">
          <span>100 per fact</span>
          <span>{text.length} / {max}</span>
          <span>{second.length} / {max}</span>
        </span>:<span>{text.length} / {max}</span>}
        <button className="primary" disabled={busy||!value||duplicate}>Send {extra?'facts':fact?'fact':'reply'}<Send/></button>
      </div>
    </form>}
  </>
}

function Punchline({room,action,busy}:Props){
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const submitted=room.answer!==undefined
  const choices=room.choices??[]
  const counts=choices.map((_,i)=>Object.values(room.answers??{}).filter(value=>value===i).length)
  const playoff=room.stage==='playoff'
  const finalist=playoff&&room.mine!==undefined
  const ranked=room.playoff&&!counts.some(Boolean)?room.playoff.qualified:counts
  const top=Math.max(...ranked)
  const sole=reveal&&top>0&&ranked.filter(n=>n===top).length===1
  const noVote=choices.length===1 && room.mine===0
  const indexes=choices.map((_,i)=>i)
  // Keep the entire anonymous ballot on each phone. A distant TV can
  // cycle through a long ballot, then focus on the two playoff lines.
  if(reveal)indexes.sort((a,b)=>ranked[b]-ranked[a]||Number(room.playoff?.finalists.includes(b)??false)-Number(room.playoff?.finalists.includes(a)??false))
  const primary=reveal&&choices.length>3?indexes.filter((i,index)=>
    room.playoff&&counts.some(Boolean)?room.playoff.finalists.includes(i):index<3||ranked[i]===top&&top>0):indexes
  if(reveal&&!host&&room.mine!=null&&!primary.includes(room.mine))primary.push(room.mine)
  const extra=indexes.filter(i=>!primary.includes(i))
  const {visible,index,pages}=useDisplayPages(room,primary,reveal?3:room.tvDistance?4:6,reveal?3600:5100)
  const caption=pages>1?' · '+(index+1)+' / '+pages:''
  const heading=playoff?reveal?'Playoff results':'Final two · Pick a winner':reveal?'The votes are in':room.playoffs?'First vote · Pick the funniest reply':'Pick the funniest reply'
  const panel=(list:number[])=><div className={'reply-grid'+(playoff?' playoff-grid':'')+(reveal?' reply-result':'')}>
      {list.map(i=>{
        const line=choices[i]
        const mine=i===room.mine
        const picked=i===room.answer
        const winner=reveal && top>0 && ranked[i]===top
        const author=room.players.find(p=>p.id===room.authors?.[i])
        const qualified=room.playoff?.qualified[i]??0
        const inFinal=room.playoff?.finalists.includes(i)
        if(reveal)return <section key={i} className={'vote reply'+(winner?' winner'+(sole&&!playoff?' sole':''):'')+(picked?' picked':'')}>
          <span>{line}</span>
          {picked&&<span className="your-choice">Your pick</span>}
          {author&&<div><Face player={author} small me={room.me}/>
            <Voters room={room} value={i} label={playoff?'Playoff vote by':'Picked by'}/>
            <span className="votes">{winner&&<CheckCircle2 aria-label="Winning reply"/>}{counts[i]+qualified}<Users aria-label="votes"/></span></div>}
          <small className="playoff-total">
            {inFinal?qualified+' first + '+counts[i]+' playoff · ':mine?'Your reply · ':''}{((counts[i]+qualified)*500).toLocaleString()} pts
          </small>
        </section>
        return <button key={i} className={'vote reply'+(picked?' picked':'')+(mine?' own':'')}
          disabled={host||picked||busy||mine||finalist||playoff&&submitted}
          onClick={()=>action({type:'answer',round:room.round,value:i})}>
          <span>{choices.length>4&&<b className="reply-index">{i+1}</b>}{line}</span>
          {picked&&<Check className="chosen"/>}
          {mine&&<span className="tiny-label">Your reply</span>}
        </button>
      })}
    </div>
  return <>
    <Prompt title={room.prompt} caption={heading+caption}/>
    {panel(visible)}
    {extra.length>0&&!room.display&&<details className="more-answers">
      <summary>Show {extra.length} more {extra.length===1?'reply':'replies'}</summary>
      {panel(extra)}
    </details>}
    {reveal&&room.playoff?<p className="fact">{!counts.some(Boolean)?'No playoff votes. The first ballot stands.':
      ranked.filter(count=>count===top).length>1?'The finalists tied! Both ballots count.':'Each vote in either round earned 500 points.'}</p>:
      !reveal&&playoff?<Hint positive={submitted||finalist} label={finalist?'Your line made the final! The other players decide.':
        submitted?'Playoff vote locked in':host?'Playoff votes · '+room.jury?.voted+' of '+room.jury?.total+' in':'Pick one finalist. Each vote adds 500 points.'}/>:
      !choices.length?<Hint label="No replies this round."/>:!reveal&&
      <Hint positive={submitted} label={noVote?'Yours was the only reply. Wait for the others to vote.':submitted?'You voted. You can still change it.':host?'Vote on your phone':'Tap a reply to vote'}/>}
  </>
}

function WhoSaid({room,action,busy}:Props){
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const submitted=room.answer!==undefined
  const author=room.players.find(p=>p.id===room.author)
  const voters=Object.entries(room.answers??{}).filter(([id])=>id!==room.author)
  const caught=voters.filter(([,vote])=>vote===room.author).length
  if(!room.prompt)return <Prompt title="No facts submitted" caption="Round complete"/>
  return <>
    <Prompt title={'“'+room.prompt+'”'} caption={reveal?'Written by '+author?.name:'Who wrote this?'}/>
    {room.isAuthor&&!reveal&&!submitted&&<p className="lead">This one’s yours. Tap any name to keep your cover. Your vote won’t count.</p>}
    {room.isAuthor&&reveal&&<p className="lead">{!voters.length?'Nobody else voted.':
      !caught?'You fooled everyone!':caught+' of '+voters.length+' guessed you.'}</p>}
    <div className="poll-grid">{room.players.map(p=>{
      const winner=room.author===p.id
      const picked=room.answer===p.id
      const votes=Object.values(room.answers??{}).filter(value=>value===p.id).length
      return <button key={p.id}
        className={'vote'+(winner?' winner':reveal&&!picked?' faded':'')+(picked?' picked':'')}
        disabled={host||reveal||picked||busy}
        onClick={()=>action({type:'answer',round:room.round,value:p.id})}>
        <Face player={p} small/>
        <Voters room={room} value={p.id}/>
        {picked&&reveal&&<span className="your-choice">Your pick</span>}
        {reveal?<span className="votes">{winner&&<CheckCircle2/>}{votes}<Users/></span>:picked&&<Check className="chosen"/>}
      </button>
    })}</div>
    {!reveal&&<Hint positive={submitted} label={submitted?'You voted. You can still change it.':host?'Vote on your phone. The author votes too.':'Tap a name to vote'}/>}
  </>
}

export default function Party(props:Props){
  const {room}=props
  if(room.stage==='write') return <Write {...props}/>
  if(room.game==='readroom')return <ReadRoom {...props}/>
  if(room.game==='punchline')return <Punchline {...props}/>
  return <WhoSaid {...props}/>
}
