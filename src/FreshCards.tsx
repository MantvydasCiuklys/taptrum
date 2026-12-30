import {useEffect,useState} from 'react'
import {ChevronDown} from 'lucide-react'
import {games} from './games'
import type {Props} from './players'
import type {Game,Room,WordGame} from './protocol'
import {guestHistory,previousTriviaIds,previousWordHints,rememberCards} from './preferences'
import {promptGames} from '../shared/replayHints.mjs'

const words=(id:Game):id is WordGame=>promptGames.includes(id)

// The server sends built-in IDs only after the cards have been revealed.
// Avoid marking a reveal seen if the phone sleeps through the entire turn.
export function useRememberWords(room:Room){
  const {game,wordCards,gameInstance,round}=room
  const reveal=room.phase==='reveal'&&room.me!=='host'&&!room.hosting&&!room.practice&&!room.display
  useEffect(()=>{
    if(!reveal||!words(game)||!wordCards?.length)return
    const record=()=>{
      if(document.hidden)return
      document.removeEventListener('visibilitychange',record)
      rememberCards(game,wordCards,gameInstance+'.'+round)
    }
    if(!document.hidden)return record()
    document.addEventListener('visibilitychange',record)
    return ()=>document.removeEventListener('visibilitychange',record)
  },[reveal,game,wordCards,gameInstance,round])
}

const labels={
  quiz:['Avoid my quiz repeats','question','questions'],
  draw:['Avoid repeat drawing words','word','words'],
  identity:['Avoid repeat identities','identity','identities'],
  imposter:['Avoid repeat Imposter words','card','cards'],
  flip:['Avoid repeat Flip It cards','card','cards'],
}
type Kind=keyof typeof labels

function Choice({room,action,busy,game,enabled}:Props&{game:Kind;enabled:boolean}){
  const [history]=useState(()=>game==='quiz'?{seen:previousTriviaIds()}:previousWordHints(game))
  const n=history.seen.length
  if(!enabled&&!n)return null
  const [label,single,many]=labels[game]
  function change(){
    const hints=enabled?{seen:null}:history
    if(game==='quiz')action({type:'freshQuiz',seen:enabled?null:guestHistory(history.seen)})
    else if(game==='draw')action({type:'freshDraw',...hints})
    else action({type:'freshWords',game,...hints})
  }
  const name=game==='quiz'?'Quiz games':games[game].title
  return <label className="fresh-questions">
    <input type="checkbox" checked={enabled} disabled={busy} onChange={change}/>
    <span><strong>{label}</strong>
      <small>{enabled?
        name+' · Favor '+many+' you haven’t seen. Uncheck to stop sharing.':
        'Share IDs of '+n.toLocaleString()+' built-in '+(n===1?single:many)+' seen on this browser with this room. '+
        (game==='quiz'?'Past answers aren’t shared.':'Recent cards are marked.')}</small>
    </span>
  </label>
}

export default function FreshCards(props:Props){
  const {room}=props
  const active=room.game==='vault'?'quiz':room.game
  const available:Partial<Record<Kind,boolean>>={quiz:room.freshQuiz,draw:room.freshDraw,...room.freshWords}
  const other=(Object.keys(available) as Kind[]).filter(game=>available[game]&&game!==active)
  return <>
    {!room.unpicked&&(words(active)||active==='quiz'||active==='draw')&&available[active]!==undefined&&
      (available[active]||room.custom?.mode!=='only')&&
      <Choice {...props} key={active} game={active} enabled={!!available[active]}/>}
    {!!other.length&&<details className="other-hints">
      <summary>Repeat protection in other games ({other.length})<ChevronDown/></summary>
      {other.map(game=><Choice {...props} key={game} game={game} enabled/>)}
    </details>}
  </>
}
