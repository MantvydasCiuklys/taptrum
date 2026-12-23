import {useState} from 'react'
import {Check,MapPin,Target} from 'lucide-react'
import {distanceKm,positionOf} from '../../shared/geography.mjs'
import World,{type Geo} from './World'
import {Face,type Props} from '../players'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import type {Room} from '../protocol'
import './atlas.css'

function localName(room:Room){
  const {labels,country}=room.place!
  const lang=navigator.language?.split('-')[0]||'en'
  let region=country
  try{region=new Intl.DisplayNames([lang],{type:'region'}).of(country)??country}catch{}
  const key=/^zh-(Hant|TW|HK|MO)/i.test(navigator.language)?'zht':lang
  return {name:labels[key]??room.prompt,region}
}
const asDistance=(km:number)=>km.toLocaleString()+' km'

export default function Atlas({room,action,busy}:Props){
  const [draft,save]=useDraft(room)
  const [inspect,focus]=useState<string>()
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const {name,region}=localName(room)
  const target=room.place!.coordinates
  const locked=room.answer!=null
  const pin=positionOf(room.answer??draft)
  const lock=()=>{if(pin&&!locked&&!busy)action({type:'answer',round:room.round,value:draft})}
  useLastCall(room,locked,lock)
  const hits=target?room.players.flatMap(player=>{
    const point=positionOf(room.answers?.[player.id])
    return point?[{player,point,km:distanceKm(point,target)}]:[]
  }).sort((a,b)=>a.km-b.km):[]
  const marks=hits.map(({player,km,point})=>({id:player.id,point,name:player.name,rank:1+hits.findIndex(h=>h.km===km)}))
  const active=inspect??(pin?room.me:hits[0]?.player.id)
  const chosen=hits.find(h=>h.player.id===active)
  const select=([x,y]:Geo)=>save(x.toFixed(3)+','+y.toFixed(3))
  const hint=host?'Tap the map on your phone. The closest pins score the most.':
    !pin?'Tap to drop a pin. Pinch or use + to zoom.':'Tap again to adjust. Drag to move the map.'
  const comparison=chosen?chosen.player.id===room.me?'Your pin':chosen.player.name+'’s pin':''
  return <section className={'atlas'+(reveal?' landed':'')}>
    <div className="atlas-title">
      <h1><bdi>{name}</bdi><span>{region}</span></h1>
      {name!==room.prompt&&<p>{room.prompt}</p>}
      {reveal?<p className="map-caption"><Target/>{chosen?comparison+' · '+asDistance(chosen.km)+' away':'The city is marked in lime.'}</p>:
        <p className="map-caption">{locked?<><Check/>Pin locked in</>:hint}</p>}
    </div>
    <div className="pin-board">
      <World pin={pin} choose={!host&&!locked&&!reveal&&!busy?select:undefined} marks={marks}
        target={target} overview={room.display} focus={reveal?active:undefined}/>
      {reveal&&hits.length>0&&<div className="closest-pins">
        {hits.map(({player,km},i)=><button key={player.id} aria-pressed={player.id===active} onClick={()=>focus(player.id)}>
          <b>{marks[i].rank}</b><Face player={player} small me={room.me}/><span>{asDistance(km)}</span>
        </button>)}
      </div>}
    </div>
    {!host&&!locked&&!reveal&&<button className="primary pin-save"
      disabled={busy||!pin} onClick={lock}>
      <MapPin/>{pin?'Lock in pin':'Place a pin first'}
    </button>}
    <p className="city-credit">Map and city data from Natural Earth</p>
  </section>
}
