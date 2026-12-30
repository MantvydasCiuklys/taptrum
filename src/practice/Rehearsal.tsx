import {ModalTitle} from '../Dialog'
import {useId,useLayoutEffect,useRef,useState} from 'react'
import {ArrowRight, CheckCircle2, Lightbulb, Monitor, RotateCcw, Smartphone} from 'lucide-react'
import {Round} from '../play/views'
import {games,isTeam} from '../games'
import type {Ack,Game,Room} from '../protocol'
import {initial,type Example,type Move} from './model'
import {core,prepare} from './core'
import {social} from './social'
import {creative} from './creative'
import {skill} from './skill'
import {taxi} from './taxi'
import {poll} from './poll'
import {soundbooth} from './soundbooth'
import {photo} from './photo'
import {dub} from './dub'
import {intro} from './intro'
import {picture} from './picture'
import {mood} from './mood'
import {lift} from './lift'
import {wake} from './wake'
import {bank} from './bank'
import {parcel} from './parcel'
import {beacon} from './beacon'
import {bags} from './bags'
import {bid} from './bid'
import {callback} from './callback'
import {link} from './link'
import {brain} from './brain'
import {receiptGame} from './receipt'
import {potato} from './potato'
import {alibi} from './alibi'
import {auction} from './auction'
import {story} from './story'
import {play} from '../sound'
import practiceStyles from './practice.css?inline'

const examples={...core,...creative,...skill,...social,taxi,poll,photo,soundbooth,dub,intro,picture,mood,lift,wake,bank,parcel,beacon,bags,bid,link,callback,brain,receipt:receiptGame,potato,alibi,auction,story}

type Props={game:Game;launch:()=>void;close:()=>void;busy:boolean;current?:boolean}

// Keep all moves inside this component. The public pane only receives the
// same props its live screen would show, even during the private steps.
function sharedView(room:Room):Room{
  const shared={...room,me:'host',answer:undefined,role:undefined,mine:undefined,isAuthor:false}
  if(room.game==='relay'){
    shared.mySketches=undefined
    if(room.phase==='play')shared.picture=undefined
  }
  if(shared.taxi)shared.taxi={...shared.taxi,job:undefined}
  if(shared.wake)shared.wake={...shared.wake,hand:undefined}
  if(shared.parcel)shared.parcel={...shared.parcel,file:undefined}
  if(shared.bags)shared.bags={...shared.bags,rule:undefined,request:undefined}
  if(shared.auction)shared.auction={...shared.auction,tip:undefined}
  if(shared.callback)shared.callback={...shared.callback,cue:undefined,cover:undefined}
  if(shared.links)shared.links={...shared.links,pair:undefined,clues:undefined}
  if(shared.split)shared.split={...shared.split,side:undefined}
  if(shared.receipt)shared.receipt={...shared.receipt,mine:undefined,exact:undefined}
  if(shared.brain&&room.phase==='play')shared.brain={...shared.brain,word:undefined,aliases:undefined,groups:undefined,mine:undefined}
  if(shared.sale)shared.sale={...shared.sale,tip:undefined,myBid:undefined}
  if(shared.story)shared.story={...shared.story,target:undefined,hand:undefined}
  if(shared.alibi)shared.alibi={...shared.alibi,details:shared.alibi.details?.map(({topic,question})=>({topic,question}))}
  if(shared.booth)shared.booth={...shared.booth,mine:undefined}
  if(shared.dub)shared.dub={...shared.dub,myCue:undefined}
  if(shared.photo)shared.photo={...shared.photo,mine:undefined}
  if(shared.shop){
    const {pick,traders,shops}=shared.shop
    shared.shop={pick,traders,shops}
  }
  if(shared.sky){
    const {targets,max,first,tops,solution}=shared.sky
    shared.sky={targets,max,first,tops,solution}
  }
  if(shared.review)shared.review={...shared.review,previous:undefined}
  if(shared.bill){
    const {crews,pictures}=shared.bill
    const visible=({ideas:_,target,title,...rest}:typeof crews[0])=>({
      ...rest,target:room.phase==='play'?undefined:target,title:room.stage==='write'?undefined:title,
    })
    shared.bill={pictures,crews:[visible(crews[0]),visible(crews[1])]}
  }
  if(room.phase==='reveal'&&shared.shelf)shared.shelf={...shared.shelf,question:undefined}
  if(room.phase==='play'){
    if(shared.echo)shared.echo={...shared.echo,echoed:undefined,echoes:undefined}
    shared.word=undefined
    shared.drawWords=undefined
    shared.partner=undefined
    shared.clueSpent=undefined
    shared.clueCount=undefined
    shared.identities=undefined
    shared.prediction=undefined
    shared.clues=undefined
    shared.call=undefined
    if(shared.tale)shared.tale={speaker:shared.tale.speaker}
    if(shared.table)shared.table={seats:shared.table.seats,swaps:shared.table.swaps}
    if(shared.lens)shared.lens={...shared.lens,tiles:shared.lens.tiles.map(tile=>({...tile,choices:[]}))}
    if(shared.collage)shared.collage={...shared.collage,target:undefined,rows:undefined}
    if(shared.shelf)shared.shelf={items:shared.shelf.items}
    if(shared.plot)shared.plot={...shared.plot,vote:undefined,cue:undefined}
    if(shared.spotted)shared.spotted={stats:shared.spotted.stats,last:shared.spotted.last}
    if(shared.vault)shared.vault={bank:shared.vault.bank,pot:shared.vault.pot,eligible:shared.vault.eligible}
    if(shared.game==='market'&&shared.market)shared.market={...shared.market,hints:[]}
    if(shared.train)shared.train={tickets:shared.train.tickets,stops:shared.train.stops,clues:[]}
    if(shared.game==='edit'&&shared.stage==='edit'){
      shared.choices=undefined
      shared.decoys=undefined
    }
  }
  return shared
}

export default function Rehearsal(props:Props){
  const [take,again]=useState(0)
  const example=examples[props.game]
  if(!example)return <>
    <ModalTitle>{games[props.game].title}</ModalTitle>
    <p>{games[props.game].rules}</p><button className="primary" onClick={props.close}>Back to rules</button>
  </>
  // Practice needs its compact layout to win even when the game board
  // stylesheet finishes loading after the rehearsal module.
  return <>
    <style>{practiceStyles}</style>
    <Take key={take} {...props} example={example} retry={()=>again(n=>n+1)}/>
  </>
}

function Take({game,example,retry,launch,current,busy}:Props&{example:Example;retry:()=>void}){
  const [room,setRoom]=useState(()=>prepare(initial(game,example)))
  const [big,onTv]=useState(false)
  const panes=useId()
  const ref=useRef<HTMLDivElement>(null)
  const guide=useRef<HTMLDivElement>(null)
  const result=room.phase==='reveal'
  const actor=room.players.find(p=>p.id===room.me)!
  const score=result&&actor.answered&&!isTeam(game)&&game!=='relay'&&game!=='bill'&&game!=='cross'
  const alternate=result?undefined:example.alternative?.(room)
  const next=result?undefined:alternate??example.advance?.(room)
  const accent=games[game].color
  const step=[room.phase,room.round,room.stage,room.tale?.speaker].join('-')
  // Private hunches and notes stay with this listener from story to vote.
  const board=room.tale?[room.phase,room.round,room.tale.speaker].join('-'):step
  // Rotating a tablet can bring both panes into view. Restore the phone’s
  // action in the footer without remounting the board or losing drafts.
  useLayoutEffect(()=>{
    if(!big)return
    const both=matchMedia('(min-width:991px)')
    const sync=()=>{if(both.matches)onTv(false)}
    sync()
    both.addEventListener('change',sync)
    return ()=>both.removeEventListener('change',sync)
  },[big])
  useLayoutEffect(()=>{
    const dialog=ref.current?.closest('dialog')
    dialog?.scrollTo(0,0)
    // A step replaces its controls. Avoid leaving focus on a recycled
    // footer button such as Show answer when returning from the TV.
    if(!big&&dialog?.open)guide.current?.focus({preventScroll:true})
    ref.current?.querySelectorAll('.sample-side').forEach(side=>side.scrollTo(0,0))
  },[step,big])

  function action(move:Move,done?:(ack:Ack)=>void){
    const frame=example.move(room,move)
    if(!frame)return
    const {gain,patch,ack}=frame
    const updated={...room,...patch}
    if(gain!=null){
      updated.players=updated.players.map(p=>p.id===room.me?{...p,gain,score:gain,answered:true}:p)
    }
    if(updated.phase==='reveal'&&!result&&!ack&&game!=='bank')play(gain?'correct':'reveal')
    done?.({ok:true,...ack})
    setRoom(updated)
    if(move.type!=='showChain')onTv(false)
  }
  const label=result?'Round complete':'Practice round'
  return <div className={'rehearsal theme-'+game+(big?' show-tv':'')} ref={ref} style={{'--accent':accent} as React.CSSProperties}>
    <header className="sample-intro">
      <img alt="" src={'/games/720/'+game+'.webp'}/>
      <div><span>{label}<span className="sample-cast"> · Sample players</span></span><ModalTitle>{games[game].title}</ModalTitle></div>
    </header>
    <div ref={guide} tabIndex={-1} className="sample-guide" role="status">{result?<CheckCircle2/>:<Lightbulb/>}
      <p>{big?(result?'Everyone sees these results.':'Everyone sees this screen. Use your phone to play.'):example.guide(room)}</p>
      {!big&&score&&<b>{actor.gain>0?'+':''}{actor.gain.toLocaleString()} {actor.gain===1?'pt':'pts'}</b>}
    </div>
    <div className="sample-switch" role="group" aria-label="Preview a screen">
      <button aria-controls={panes+'-phone'} aria-pressed={!big} title="Your phone" onClick={()=>onTv(false)}><Smartphone/>Your phone</button>
      <button aria-controls={panes+'-tv'} aria-pressed={big} title="Big screen" onClick={()=>onTv(true)}><Monitor/>Big screen</button>
    </div>
    <div className="sample-panes">
      <section className="sample-pane tv-side" id={panes+'-tv'}>
        <h3><Monitor/>Big screen</h3>
        <div className="sample-side match host">
          <Round key={step} room={sharedView(room)} busy={false} action={()=>{}}/>
        </div>
      </section>
      <section className="sample-pane phone-side" id={panes+'-phone'}>
        <h3><Smartphone/>Your phone{!result&&<span>Play here</span>}</h3>
        <div className="sample-side match player">
          <Round key={board} room={room} busy={false} action={action} onPracticeDraw={picture=>setRoom(r=>({...r,picture}))}/>
        </div>
      </section>
    </div>
    {(big||result||next)&&<footer className="sample-footer">
      {result?<><button className="secondary" onClick={retry}><RotateCcw/>Try again</button>
        <button className="primary" disabled={busy} onClick={launch}>{current?'Choose game':'Host game'}<ArrowRight/></button>
      </>:big?<button className="primary" onClick={()=>onTv(false)}><Smartphone/>Back to phone</button>:
        <button className={alternate?'secondary':'primary'} onClick={()=>action({type:'continue'})}>{next}<ArrowRight/></button>}
    </footer>}
  </div>
}
