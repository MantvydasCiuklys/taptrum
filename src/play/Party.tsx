import {useDraft} from './useDraft'
import {useDisplayPages} from './useDisplayPages'
import {Check, CheckCircle2, LockKeyhole, Send, Users} from 'lucide-react'
import {Face, type Props} from '../players'
import {Prompt, Hint} from './controls'
import {Responses} from './Responses'
import './party.css'
import './answer-details.css'

function ReadRoom({room,busy,action}:Props){
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const raise=room.stage==='raise'
  const submitted=room.answer!==undefined
  const responses=room.respondents??0
  const total=room.correct??0
  const send=(value:number)=>action({type:'answer',value,round:room.round})
  return <>
    <Prompt title={room.prompt} caption={reveal?'The result':raise?'Answer privately':'Make a prediction'}/>
    {reveal?room.correct!==undefined?<div className="split-reveal">
      <div className="tally"><strong>{total}</strong> of {responses} said yes</div>
      <div className="tally-pips">{Array.from({length:responses},(_,i)=><i key={i} className={i<total?'raised':''}/>)}</div>
      <p>Predictions</p>
      <div className="identity-list">{room.players.map(p=>
        <div key={p.id} className={room.answers?.[p.id]===total?'winner':''}>
          <Face player={p} small/>
          <b>{room.answers?.[p.id]??'–'}</b>
        </div>)}</div>
    </div>:<Hint label="Round skipped. We need at least 3 answers to show a total."/>:raise?<>
      {!host&&!submitted&&<div className="binary">
        <button className="secondary" disabled={busy} onClick={()=>send(1)}>Yes, I have</button>
        <button className="secondary" disabled={busy} onClick={()=>send(0)}>No, I haven’t</button>
      </div>}
      {submitted?<Hint label="Answer saved privately" positive/>:
        <p className="privacy"><LockKeyhole/>{host?'Answer on your phone. ':''}Only the total is shown, after 3 or more answers.</p>}
      {host&&<Responses room={room}/>}
      <p className="phone-help">Next, guess how many people said yes.</p>
    </>:<>
      <h2>How many of the {responses} said yes?</h2>
      <p className="phone-help">Count your own answer too.</p>
      {host?<Responses room={room}/>:<>
        <div className="predict-grid">{Array.from({length:responses+1},(_,i)=>
          <button key={i} className={'secondary'+(room.answer===i?' picked':'')} disabled={busy||submitted} onClick={()=>send(i)}>{i}</button>)}</div>
        <Hint positive={submitted} label={submitted?'Prediction saved':'Tap a number to predict'}/>
      </>}
    </>}
  </>
}

function Write({room,action,busy}:Props){
  const [text,setText]=useDraft(room)
  const host=room.me==='host'
  const fact=room.game==='whosaid'
  const max=fact?100:80
  const caption=fact?'Share a fact':'Write a one-liner'
  const help=fact?'Choose something you’re happy to share. Leave out your name.':'Make it funny. The group will vote for their favorite reply.'
  return <>
    <Prompt title={room.prompt} caption={caption}/>
    {host?<><p className="lead">Write on your phone. {help}</p><Responses room={room}/></>:
    room.answer!==undefined?<><Hint label={fact?'Fact submitted':'Reply submitted'} positive/><p className="phone-help">Waiting for the others. Get ready to vote.</p></>:
    <form className="write-entry" onSubmit={e=>{
      e.preventDefault()
      if(!busy&&text.trim())action({type:'answer',round:room.round,value:text.trim()})
    }}>
      <p>{help}</p>
      <textarea value={text} onChange={e=>setText(e.target.value.replace(/\n+/g,' '))} rows={3}
        aria-label={fact?'Your fact':'Your reply'} maxLength={max} autoComplete="off"
        placeholder={fact?'I once…':'Your reply'}/>
      <div>
        <span>{text.length} / {max}</span>
        <button className="primary" disabled={busy||!text.trim()}>Submit {fact?'fact':'reply'}<Send/></button>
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
        if(reveal)return <section key={i} className={'vote reply'+(winner?' winner':'')}>
          <span>{line}</span>
          {author&&<div><Face player={author} small/>
            <span className="votes">{winner&&<CheckCircle2 aria-label="Winning reply"/>}{counts[i]+qualified}<Users aria-label="votes"/></span></div>}
          <small className="playoff-total">
            {inFinal?qualified+' first + '+counts[i]+' playoff · ':mine?'Your reply · ':''}{((counts[i]+qualified)*500).toLocaleString()} pts
          </small>
        </section>
        return <button key={i} className={'vote reply'+(picked?' picked':'')+(mine?' own':'')}
          disabled={host||submitted||busy||mine||finalist}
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
      <Hint positive={submitted} label={noVote?'Yours was the only reply. Wait for the others to vote.':submitted?'Vote locked in':host?'Vote on your phone':'Tap a reply to vote'}/>}
  </>
}

function WhoSaid({room,action,busy}:Props){
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const submitted=room.answer!==undefined
  const author=room.players.find(p=>p.id===room.author)
  if(!room.prompt)return <Prompt title="No facts submitted" caption="Round complete"/>
  return <>
    <Prompt title={'“'+room.prompt+'”'} caption={reveal?'Written by '+author?.name:'Who wrote this?'}/>
    {room.isAuthor&&!reveal&&!submitted&&<p className="lead">This one’s yours. Tap any name to keep your cover. Your vote won’t count.</p>}
    <div className="poll-grid">{room.players.map(p=>{
      const winner=room.author===p.id
      const picked=room.answer===p.id
      const votes=Object.values(room.answers??{}).filter(value=>value===p.id).length
      return <button key={p.id}
        className={'vote'+(winner?' winner':'')+(picked?' picked':'')}
        disabled={host||reveal||submitted||busy}
        onClick={()=>action({type:'answer',round:room.round,value:p.id})}>
        <Face player={p} small/>
        {reveal?<span className="votes">{winner&&<CheckCircle2/>}{votes}<Users/></span>:picked&&<Check className="chosen"/>}
      </button>
    })}</div>
    {!reveal&&<Hint positive={submitted} label={submitted?'Vote locked in':host?'Everyone votes, including the author':'Tap a name to vote'}/>}
  </>
}

export default function Party(props:Props){
  const {room}=props
  if(room.stage==='write') return <Write {...props}/>
  if(room.game==='readroom')return <ReadRoom {...props}/>
  if(room.game==='punchline')return <Punchline {...props}/>
  return <WhoSaid {...props}/>
}
