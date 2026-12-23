import {useDraft} from './useDraft'
import {returnMovesOn,returnSends} from './returnKey'
import {useLastCall} from './useLastCall'
import {Check, CheckCircle2, LockKeyhole, Send, Users} from 'lucide-react'
import {Face, Voters, type Props} from '../players'
import {Prompt, Hint} from './controls'
import NumberPad from './NumberPad'
import './party.css'

export function Responses({room}:Pick<Props,'room'>){
  return <div className="response-list">{room.players.map(player=>
    <div key={player.id} className={player.answered?'done':''}>
      <Face player={player} small/>
      {player.answered?<CheckCircle2 aria-label="Submitted"/>:<i role="img" aria-label="Waiting"/>}
    </div>)}</div>
}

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
      <p className="phone-help">Count your own answer too.</p>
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
  const caption=fact?'Share a fact':'Write a one-liner'
  const answered=room.answer!==undefined
  const send=()=>{
    if(!busy&&!answered&&text.trim())action({type:'answer',round:room.round,value:text.trim(),second:second.trim()||undefined})
  }
  // A half-written fact is personal, so it stays on the phone.
  useLastCall(room,fact||answered,send)
  const help=fact?'Choose something you’re happy to share. Leave out your name.':'Make it funny. The group will vote for their favorite reply.'
  return <>
    <Prompt title={room.prompt} caption={caption}/>
    {host?<><p className="lead">Write on your phone. {help}</p><Responses room={room}/></>:
    room.answer!==undefined?<><Hint label={fact?'Fact sent':'Reply sent'} positive/><p className="phone-help">Next, everyone votes.</p></>:
    <form className="write-entry" onSubmit={e=>{
      e.preventDefault()
      send()
    }}>
      <p>{help}{fact?' It’s only sent when you tap the button.':' If time runs out, we send what you have.'}</p>
      <textarea {...pair?returnMovesOn:returnSends} value={text} onChange={e=>setText(e.target.value.replace(/\n+/g,' '))} rows={3}
        aria-label={fact?'Your fact':'Your reply'} maxLength={max} autoComplete="off"
        placeholder={fact?'I once…':'Your reply'}/>
      {pair&&<textarea {...returnSends} value={second} onChange={e=>setSecond(e.target.value.replace(/\n+/g,' '))} rows={2}
        aria-label="A second fact" maxLength={max} autoComplete="off" placeholder="Add another (optional)"/>}
      <div>
        <span>{pair?'':text.length+' / '+max}</span>
        <button className="primary" disabled={busy||!text.trim()}>Send {pair&&second.trim()?'facts':fact?'fact':'reply'}<Send/></button>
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
  const top=Math.max(...counts)
  // The funniest reply goes first once the votes are in.
  const order=choices.map((_,i)=>i)
  if(reveal)order.sort((a,b)=>counts[b]-counts[a])
  const sole=reveal&&top>0&&counts.filter(n=>n===top).length===1
  const noVote=choices.length===1 && room.mine===0
  return <>
    <Prompt title={room.prompt} caption={reveal?'The votes are in':'Pick the funniest reply'}/>
    <div className="reply-grid">
      {order.map(i=>{
        const line=choices[i]
        const mine=i===room.mine
        const picked=i===room.answer
        const winner=reveal && top>0 && counts[i]===top
        const author=room.players.find(p=>p.id===room.authors?.[i])
        return <button key={i}
          className={'vote reply'+(winner?' winner'+(sole?' sole':''):'')+(picked?' picked':'')+(mine&&!reveal?' own':submitted&&!picked&&!reveal?' faded':'')}
          disabled={host||reveal||submitted||busy||mine}
          onClick={()=>action({type:'answer',round:room.round,value:i})}>
          <span>{line}</span>
          {picked&&reveal&&<span className="your-choice">Your pick</span>}
          {!reveal&&picked&&<Check className="chosen"/>}
          {mine&&!reveal&&<span className="tiny-label">Your reply</span>}
          {reveal&&author&&<div><Face player={author} small/>
            <Voters room={room} value={i}/>
            <span className="votes">{winner&&<CheckCircle2/>}{counts[i]}<Users/></span></div>}
        </button>
      })}
    </div>
    {!choices.length?<Hint label="No replies this round."/>:!reveal&&
      <Hint positive={submitted} label={noVote?'Yours was the only reply. Wait for the others to vote.':submitted?'Vote locked in':host?'Vote on your phone':'Tap a reply to vote'}/>}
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
        className={'vote'+(winner?' winner':(reveal||submitted)&&!picked?' faded':'')+(picked?' picked':'')}
        disabled={host||reveal||submitted||busy}
        onClick={()=>action({type:'answer',round:room.round,value:p.id})}>
        <Face player={p} small/>
        <Voters room={room} value={p.id}/>
        {picked&&reveal&&<span className="your-choice">Your pick</span>}
        {reveal?<span className="votes">{winner&&<CheckCircle2/>}{votes}<Users/></span>:picked&&<Check className="chosen"/>}
      </button>
    })}</div>
    {!reveal&&<Hint positive={submitted} label={submitted?'Vote locked in':host?'Vote on your phone. The author votes too.':'Tap a name to vote'}/>}
  </>
}

export default function Party(props:Props){
  const {room}=props
  if(room.stage==='write') return <Write {...props}/>
  if(room.game==='readroom')return <ReadRoom {...props}/>
  if(room.game==='punchline')return <Punchline {...props}/>
  return <WhoSaid {...props}/>
}
