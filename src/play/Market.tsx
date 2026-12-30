import {useState} from 'react'
import {
  Apple, Bike, BookOpen, CakeSlice, Camera, Candy, Carrot, Check, Cherry, Coffee, Cookie, Croissant,
  Disc3, Donut, Egg, Eye, EyeOff, Fish, Flower2, Gem, Glasses, Guitar, IceCreamCone, Lamp, Map, MapPin,
  Palette, Pizza, Radio, Shirt, ShoppingBag, Soup, Sprout, ToyBrick, Umbrella, Watch,
} from 'lucide-react'
import {Voters,type Props} from '../players'
import {Hint,useVisibleAction} from './controls'
import {useDraft} from './useDraft'
import {useLastCall} from './useLastCall'
import './market.css'

const shops={Apples:Apple,Coffee,Donuts:Donut,Cakes:CakeSlice,Pizza,Flowers:Flower2,Vinyl:Disc3,
  Cameras:Camera,Books:BookOpen,Plants:Sprout,Watches:Watch,Bikes:Bike,Shirts:Shirt,
  Bread:Croissant,Bags:ShoppingBag,Maps:Map,
  Fish,Candy,'Ice cream':IceCreamCone,Guitars:Guitar,Jewels:Gem,Glasses,Eggs:Egg,Carrots:Carrot,
  Cherries:Cherry,Soup,Cookies:Cookie,Paint:Palette,Lamps:Lamp,Umbrellas:Umbrella,Toys:ToyBrick,Radios:Radio}

export default function Market({room,action,busy}:Props){
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const retry=room.stage==='retry'
  const {size,hints}=room.market!
  const board=room.choices!
  const [draft,save]=useDraft(room)
  const selected=!reveal&&/^(?:[0-9]|1[0-5])$/.test(draft)?Number(draft):undefined
  const [help,toggle]=useState(retry)
  const pin=typeof room.answer==='number'?room.answer:selected
  const locked=room.answer!==undefined
  const lock=()=>{if(selected!==undefined&&!locked&&!busy)action({type:'answer',value:selected,round:room.round})}
  useLastCall(room,locked,lock)
  const commit=useVisibleAction<HTMLButtonElement>(selected!==undefined&&!locked)
  const count=room.market!.count??room.players.filter(p=>p.connected||p.answered).length
  const answers=Object.values(room.answers??{})
  const found=answers.filter(v=>v===room.correct).length
  const solved=found===count&&found>0
  const badge=reveal?(solved?'Map solved!':found+' of '+count+' pins correct'):retry?'One more try':host?size+' clues · One meeting point':hints.length?'Read your clue out loud':'Listen to the clues and choose a stall'
  const lead=reveal?'Meet at '+board[room.correct!]:retry?'Compare clues again':'Where do we meet?'
  return <section className="market">
    <div className="market-copy">
      <span className="kicker">{badge}</span>
      {(host||reveal)&&<h1>{lead}</h1>}
      {!host&&reveal&&<p className="my-pin">{pin===room.correct?<><Check/>You found it</>:locked?'You pinned '+board[pin!]:'No pin this time'}</p>}
      {host&&!reveal&&<p>{retry?'The first pins missed the mark. Try another stall together.':
        'Read the clues on your phones. Find the only stall that fits them all.'}</p>}
      <div className="market-hints">
        {hints.map(({index,text,orphan})=>
          <div key={index}><span>{index+1}</span><div>{!reveal&&orphan&&<small>Extra clue</small>}{text}</div></div>)}
      </div>
      {host&&!reveal&&<div className="market-pins"><MapPin/>Everyone pins the same stall.</div>}
      {!host&&!reveal&&!!hints.length&&<button className="text-button market-assist" aria-pressed={help} onClick={()=>toggle(!help)}>
        {help?<EyeOff/>:<Eye/>}{help?'Hide highlights':'Show possible stalls'}
      </button>}
    </div>
    <div>
      <div className="market-grid" role="group" aria-label="Market stalls">
        {board.map((name,i)=>{
          const Icon=shops[name as keyof typeof shops]
          const winner=reveal&&i===room.correct
          const picked=!host&&i===pin
          const pins=reveal?answers.filter(a=>a===i).length:0
          const dim=!host&&!reveal&&help&&hints.some(h=>!h.spots.includes(i))
          return <button key={i} disabled={host||reveal||locked||busy} aria-pressed={host?undefined:picked}
            className={[winner?'destination':'',picked?'pinned':'',dim?'unlikely':''].join(' ')}
            onClick={()=>save(String(i))}>
            <Icon aria-hidden="true"/>{name}
            {reveal&&pins>0?<span role="img" aria-label={pins+' pins'}>{pins}</span>:picked||winner?<span><MapPin/></span>:null}
            {host&&<Voters room={room} value={i}/>}
          </button>
        })}
      </div>
      {!host&&!reveal&&(!locked?
        <button ref={commit} className="primary market-commit" disabled={selected===undefined||busy}
          onClick={lock}>
          {selected!==undefined?<><MapPin/>Pin {board[selected]}</>:'Choose a stall'}
        </button>:<Hint positive label={'Pinned '+board[pin!]+' · Compare clues out loud'}/>)}
    </div>
  </section>
}
