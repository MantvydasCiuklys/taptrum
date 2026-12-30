import {useLayoutEffect,useRef,type CSSProperties} from 'react'
import {ArrowRight,Check,Clapperboard,Film} from 'lucide-react'
import {pictureName} from '../../shared/plot.mjs'
import Avatar from '../Avatar'
import {addressAsYou,type Props} from '../players'
import type {Room} from '../protocol'
import SavePoster,{storyTitle} from './SavePoster'
import './plot.css'

type View=Pick<Props,'room'>
const art=(picture:string)=>'/plot/'+picture+'.svg'
const author=(room:Room,id:string)=>room.players.find(player=>player.id===id)?.name??'Guest'
const number=(n:number)=>String(n).padStart(2,'0')
const ballotCount=(count:number)=>count+(count===1?' vote':' votes')

function Filmstrip({room}:View){
  const previous=room.plot!.chapters.slice(0,-1)
  const strip=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    // Long stories open on the latest chapter. Earlier frames can be
    // revisited without changing the shared screen or the current vote.
    const row=strip.current
    if(row)row.scrollLeft=row.scrollWidth
  },[previous.length])
  if(!previous.length)return null
  return <aside className="plot-previous">
    <span><Film aria-hidden="true"/>Story so far</span>
    <div ref={strip} className="plot-strip" role="region" aria-label="Previous pictures in story order" tabIndex={0}>
      {previous.flatMap(({id,pictures},i)=>pictures.map(picture=>{
        const title=`Chapter ${i+1} · ${author(room,id)} · ${pictureName(picture)}`
        return <img key={picture} src={art(picture)} alt={title} title={title} draggable={false}/>
      }))}
    </div>
  </aside>
}

function Ballot({room,action,busy}:Props){
  const host=room.me==='host'
  const {next,options,vote,votes}=room.plot!
  const yours=next&&addressAsYou(room,next)
  const nextUp=next&&(yours?'You tell the next chapter.':author(room,next)+' is next.')
  const chapter=next&&(yours?'your':author(room,next)+'’s')
  const title=next?'Vote for the next twist':'After the credits'
  return <section className="plot-ballot">
    <div className="plot-ballot-copy">
      <h2>{title}</h2>
      <p>{next?host?'Pick a picture on your phone for '+chapter+' chapter.':nextUp:
        'Pick a picture for one last line together.'}</p>
      {host&&<span>{ballotCount(votes)} so far</span>}
    </div>
    <div className="plot-options" role="group" aria-label={title}>
      {options.map((picture,i)=>{
        const selected=!host&&vote===i
        const body=<>
          <span className="plot-frame">
            <img src={art(picture)} alt="" draggable={false}/>
            {selected&&<span><Check aria-hidden="true"/></span>}
          </span>
          <span>{pictureName(picture)}</span>
        </>
        return host?<div key={picture}>{body}</div>:
          <button key={picture} aria-pressed={selected} disabled={busy}
            onClick={()=>{if(!selected)action({type:'story',round:room.round,index:i})}}>
            {body}
          </button>
      })}
    </div>
    {!host&&<div role="status" className={'plot-ballot-note'+(vote!==undefined?' voted':'')}>
      {vote===undefined?'Tap a picture to vote in secret.':<><Check/>Vote saved. Tap another to switch.</>}
    </div>}
  </section>
}

function Live(props:Props){
  const {room,busy,action}=props
  const {chapters,next,votes,cue}=room.plot!
  const current=chapters[chapters.length-1]
  const player=room.players.find(p=>p.id===current.id)
  const mine=current.id===room.me
  const offline=!mine&&!room.practice&&!player?.connected
  const first=current.pictures.length===2
  const last=!next
  const name=player?.name??'A guest'
  const heading=addressAsYou(room,current.id)?'Your turn':offline?name+' is offline':name+'’s turn'
  const directive=offline?'Tell this part together while they reconnect.':first?'Start the story out loud with both pictures.':
    last?'Tell the ending out loud.':'Tell the next part out loud.'
  const handoff=!next?'The audience picks the final picture':next===room.me?'You tell the next chapter':author(room,next)+' is next'
  return <section className={'plot-stage'+(mine?' narrating':'')+(first?' opening':'')}>
    <header className="plot-intro">
      <h1>{player&&<Avatar index={player.avatar} size={42}/>}{heading}</h1>
      {(mine||room.me==='host'||offline)&&<p>{directive}</p>}
    </header>
    <div className="plot-now" role="group" aria-label="Current chapter">
      {current.pictures.map(picture=><figure key={picture}>
        <img src={art(picture)} alt="" draggable={false}/>
        <figcaption>{pictureName(picture)}</figcaption>
      </figure>)}
    </div>
    {mine?<div className="plot-pass">
      {cue&&<p className="plot-cue"><strong>Idea</strong> {first?'“'+cue+'”':cue}</p>}
      <p>{handoff} · {ballotCount(votes)}</p>
      <button className="primary" disabled={busy} onClick={()=>action({type:'story',round:room.round})}>
        {last?'Finish story':'Pass it on'}<ArrowRight/>
      </button>
    </div>:<Ballot {...props}/>}
    <Filmstrip room={room}/>
  </section>
}

export function PlotResult({room}:View){
  const {chapters,credits,ending}=room.plot!
  const size=chapters.reduce((n,chapter)=>n+chapter.pictures.length,0)
  const across=size<=6?size:Math.ceil(size/2)
  const narrow=size===4?2:size>9?4:3
  const layout={'--wide':across,'--tight':narrow} as CSSProperties
  return <section className="plot-finish">
    <h1>{storyTitle(room)}</h1>
    <div className={'plot-collage'+(size>6?' long':'')} style={layout} role="group" aria-label="Our story in pictures">
      {chapters.map(({pictures,id},i)=>
        <figure key={i} className={pictures.length===2?'plot-opening-pair':''}>
          <div>{pictures.map(picture=>
            <img key={picture} src={art(picture)} alt={pictureName(picture)}/>
          )}</div>
          <figcaption title={author(room,id)}><span>{number(i+1)}</span>{author(room,id)}</figcaption>
        </figure>
      )}
    </div>
    <div className="plot-outro">
      {credits&&<aside className="plot-credits">
        <img src={art(credits)} alt=""/>
        <div>
          <span><Clapperboard aria-hidden="true"/>After the credits</span>
          <h2>{pictureName(credits)}</h2>
          <p>One last line together{ending?<> · <q>{ending}</q></>:'.'}</p>
        </div>
      </aside>}
      <SavePoster room={room}/>
    </div>
  </section>
}

export default function Plot(props:Props){
  return props.room.phase==='play'?<Live {...props}/>:<PlotResult room={props.room}/>
}
