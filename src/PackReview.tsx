import {useState} from 'react'
import {Download,Eye,EyeOff,FileInput,LockKeyhole,Pencil} from 'lucide-react'
import {games} from './games'
import {downloadPack,preparePack,type PreparedPack,type SavedPack} from './customData'

export type PackReviewInfo={kind:'host'|'import'|'download';pack:SavedPack;saved?:SavedPack}
type Props={
  review:PackReviewInfo
  busy?:boolean
  back:()=>void
  edit:(index:number)=>void
  open:(pack:SavedPack)=>void
  host?:(pack:PreparedPack,playHere:boolean)=>void
}

export default function PackReview({review,busy,back,edit,open,host}:Props){
  const {kind,pack,saved}=review
  const {game,count,mode}=pack
  const quiz=game==='quiz'
  const secret=game==='imposter'
  const download=kind==='download'
  const imported=kind==='import'
  const used=quiz?saved?.used?.length??0:0
  const [resume,setResume]=useState(used>0&&used<count)
  const [shown,reveal]=useState(false)
  const [error,warn]=useState('')
  function start(playHere:boolean){
    try{host?.(preparePack(game,pack,saved,resume),playHere)}
    catch(err){warn((err as Error).message)}
  }
  const note=download?'The file includes the pack name and all cards'+(quiz?', including correct answers':secret?', including secret words':'')+'. Anyone with the file can read them.':
    imported?'Check the cards before opening. They stay on this device until you choose to use them.':
    'Creating a room sends the cards to Taptrum for this game. Your pack name stays on this device.'
  return <>
    <div className="pack-content pack-review">
      <div className="pack-summary">
        <b>{pack.name||games[game].title}</b>
        <span>{count} {count===1?'card':'cards'} · {mode==='mix'?'Mixed with built-in':'Custom only'}</span>
      </div>
      <p className="pack-privacy"><LockKeyhole/>{note}</p>
      {kind==='host'&&<>
        {quiz&&saved&&used>0&&used<count&&<label className="pack-continue">
          <input type="checkbox" checked={resume} onChange={e=>setResume(e.target.checked)}/>
          <span>Continue with {count-used} unseen {count-used===1?'question':'questions'}
            <small>{resume?'Uncheck to reshuffle the whole pack.':'All questions will be available again.'}</small>
          </span>
        </label>}
        {quiz&&saved&&used===count&&<p>All questions played. Starting a room reshuffles this pack.</p>}
        {quiz&&!saved&&<p>Save a copy before hosting to pick up where you left off next time.</p>}
        {secret&&pack.paired&&<p>Both words are ready. Choose Close words in lobby settings to use the pairs.</p>}
      </>}
      {(quiz||secret)&&<button className="text-button pack-answers-toggle" aria-pressed={shown}
        onClick={()=>reveal(!shown)}>{shown?<EyeOff/>:<Eye/>}{shown?'Hide':'Show'} {quiz?'answers':'secret words'}</button>}
      <ol className="pack-rows">
        {pack.cards.map((card,i)=><li key={i}>
          <span>{i+1}</span>
          <div>{typeof card==='string'?card:'question' in card?<>{card.question}
            {shown&&<small>{card.choices[card.correct]}</small>}</>:<>{card.category}
            {shown&&<small>{[card.word,card.other].filter(Boolean).join(' · ')}</small>}</>}</div>
          {kind==='host'&&typeof card!=='string'&&<button className="icon" aria-label={'Edit card '+(i+1)} onClick={()=>edit(i)}><Pencil/></button>}
        </li>)}
      </ol>
    </div>
    <div className="pack-bottom pack-review-actions">
      {error&&<p role="alert">{error}</p>}
      <div>
        {download?<><button className="secondary" onClick={back}>Cancel</button>
          <button className="primary" onClick={()=>{downloadPack(pack);back()}}><Download/>Download file</button></>:
          imported?<><button className="secondary" onClick={back}>Cancel</button>
            <button className="primary" onClick={()=>open(pack)}><FileInput/>Open in editor</button></>:
          <><button className="secondary" disabled={busy} onClick={()=>start(true)}>Host &amp; play</button>
            <button className="primary" disabled={busy} onClick={()=>start(false)}>Create room</button></>}
      </div>
    </div>
  </>
}
