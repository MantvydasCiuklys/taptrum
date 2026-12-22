import {useState} from 'react'
import {ArrowRight, Mail, Plus, Shuffle} from 'lucide-react'
import {pictures,pictureName} from '../shared/plot.mjs'
import {belongings,objectLabel,itemArt} from '../shared/shelf.mjs'
import {Modal,ModalTitle} from './Dialog'
import type {Postcard,Room,Trip} from './protocol'
import type {Props} from './players'
import './postcards.css'

const places=pictures.filter(p=>p.pack==='places')
const art=(id:string)=>'/plot/'+id+'.svg'
const player=(room:Room,id:string)=>room.players.find(p=>p.id===id)?.name
function shuffled<T,>(items:T[]){
  const deck=items.slice()
  for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  return deck
}

export function Stamp({room,card}:{room:Room;card:Postcard}){
  return <div className="travel-stamp">
    <div><img src={art(card.place)} alt=""/><Plus size={16}/><img src={itemArt(card.item)} alt=""/></div>
    <div><strong>{pictureName(card.place)} + {objectLabel(card.item)}</strong>
      <span>{player(room,card.from)} &amp; {player(room,card.by)}</span>
    </div>
  </div>
}

function Pack({room,busy,action,trip,back}:Props&{trip?:Trip;back:()=>void}){
  const [deck]=useState(()=>shuffled(trip?belongings:places))
  const [start,next]=useState(0)
  const [pick,choose]=useState('')
  const left=deck.filter(o=>!trip||!room.postcards?.wall.some(c=>c.place===trip.place&&c.item===o.id))
  const options=left.length?left.concat(left).slice(start%left.length,start%left.length+Math.min(3,left.length)):[]
  const valid=options.some(o=>o.id===pick)
  return <>
    {trip?<><h3>Pack for {pictureName(trip.place)}</h3>
      <p>{player(room,trip.from)} picked the destination. What’s the last thing you’d expect to find there?</p></>:
      <><h3>Pick a destination</h3><p>Anyone in this lobby can pack one surprise item for your trip.</p></>}
    <div className="souvenirs">
      {options.map(o=><button type="button" key={o.id} aria-pressed={pick===o.id} onClick={()=>choose(o.id)}>
        <img src={trip?itemArt(o.id):art(o.id)} alt=""/>{o.label}
      </button>)}
    </div>
    <div className="travel-tools">
      {left.length>3&&<button className="text-button" onClick={()=>{choose('');next((start+3)%left.length)}}><Shuffle/>More choices</button>}
      <button className="text-button" onClick={back}>Back</button>
    </div>
    <p className="post-note">{!left.length?'That trip is full. Pick another destination.':
      trip?'Share both names and pictures with this room.':'Your name and destination will be visible in this room.'}</p>
    <button className="primary" disabled={!valid||busy} onClick={()=>action(trip?
      {type:'postcard',kind:'post',id:trip.id,item:pick}:{type:'postcard',kind:'offer',place:pick},
      result=>{if(result.ok)back()})}>
      {trip?'Add to wall':'Open trip'}<ArrowRight/>
    </button>
  </>
}

function Club({room,action,busy,close}:Props&{close:()=>void}){
  const [mode,show]=useState<'choose'|'new'|number>('choose')
  const {offers,wall}=room.postcards??{offers:[],wall:[]}
  const own=offers.find(p=>p.from===room.me)
  const me=room.players.find(p=>p.id===room.me)
  const paired=(id:string)=>wall.some(c=>(c.from===id&&c.by===room.me)||(c.from===room.me&&c.by===id))
  const available=offers.filter(o=>o!==own&&!paired(o.from))
  const current=available.find(o=>o.id===mode)
  const completed=!!me&&room.players.length>1&&room.players.every(p=>p===me||paired(p.id))
  return <Modal pinned className="postcards" close={close}>
    <ModalTitle>Postcard Club</ModalTitle>
    {me&&(current||mode==='new')?
      <Pack key={mode} room={room} action={action} busy={busy} trip={current} back={()=>show('choose')}/>:
      <>
        {me&&!completed&&<>
          {own?<div className="open-trip"><img src={art(own.place)} alt=""/>
            <div role="status"><strong>{pictureName(own.place)}</strong><span>Waiting for a travel buddy</span></div>
            <button disabled={busy} className="text-button" onClick={()=>action({type:'postcard',kind:'cancel'})}>Cancel</button>
          </div>:<p>One person picks a place. A friend packs a surprise. Explain how you’d use it there.</p>}
          {available.length>0&&<div className="travel-list">
            {available.map(o=><button key={o.id} onClick={()=>show(o.id)}>
              <img src={art(o.place)} alt=""/><span>Pack for {player(room,o.from)}<small>{pictureName(o.place)}</small></span><ArrowRight/>
            </button>)}
          </div>}
          {!own&&<button className={available.length?'secondary':'primary'} onClick={()=>show('new')}>Start a postcard</button>}
        </>}
        {completed&&<p>One stamp with every player! Can you explain how you’d use each item?</p>}
        {wall.length>0&&<section aria-live="polite">
          <h3>Postcard wall · {wall.length}</h3>
          {wall.map(card=><Stamp key={card.id} room={room} card={card}/>)}
        </section>}
        <p className="post-note">Optional while you wait. The wall clears when the game starts.</p>
      </>}
  </Modal>
}

export function Postcards({room,busy,action}:Props){
  const [open,setOpen]=useState(false)
  const latest=room.postcards?.wall[0]
  const invitations=room.postcards?.offers.filter(o=>o.from!==room.me).length
  const active=room.players.some(p=>p.id===room.me)
  if(!active&&!latest&&!open)return null
  return <div className="postcard-entry">
    <button className="postcard-link" onClick={()=>setOpen(true)} aria-label={latest?'Postcard Club':undefined}>
      {latest?<Stamp room={room} card={latest}/>:<><Mail size={18}/>{invitations?'Pack for a friend':'Postcard Club'}
        <small>While you wait</small></>}
      <ArrowRight size={17}/>
    </button>
    {open&&<Club room={room} action={action} busy={busy} close={()=>setOpen(false)}/>}
  </div>
}
