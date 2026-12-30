import {useState} from 'react'
import {
  Apple, Bike, BookOpen, CakeSlice, Camera, Candy, Carrot, Check, Cherry, Coffee, Cookie, Croissant,
  Disc3, Donut, Egg, Eye, EyeOff, Fish, Flower2, Gem, Glasses, Guitar, IceCreamCone, Lamp, Map, MapPin,
  Palette, Pizza, Radio, Shirt, ShoppingBag, Soup, Sprout, ToyBrick, Umbrella, Watch,
  Amphora, Banana, Bell, Citrus, Clock, CookingPot, CupSoda, Dice5, Drama, Fan, Flashlight, Gamepad2,
  Gift, Image, KeyRound, Laptop, Mail, Medal, Milk, Moon, Nut, Paintbrush, PawPrint, Pen, Piano, Sandwich,
  Shell, Sofa, Star, Store, Ticket, Volleyball, Wallet, Wheat, Wrench,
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
  Cherries:Cherry,Soup,Cookies:Cookie,Paint:Palette,Lamps:Lamp,Umbrellas:Umbrella,Toys:ToyBrick,Radios:Radio,
  Bananas:Banana,Lemons:Citrus,Nuts:Nut,Milk,Soda:CupSoda,Rolls:Sandwich,Pasta:CookingPot,Wheat,
  Gifts:Gift,Keys:KeyRound,Pens:Pen,Tickets:Ticket,Bells:Bell,Wallets:Wallet,Fans:Fan,Sofas:Sofa,
  Clocks:Clock,Torches:Flashlight,Pianos:Piano,Balls:Volleyball,Tools:Wrench,Games:Gamepad2,
  Laptops:Laptop,Brushes:Paintbrush,Shells:Shell,Pots:Amphora,Cards:Mail,Dice:Dice5,Medals:Medal,
  Masks:Drama,Pets:PawPrint,Posters:Image}

export default function Market({room,action,busy}:Props){
  const host=room.me==='host'
  const reveal=room.phase==='reveal'
  const retry=room.stage==='retry'
  const {size,hints,signs,readers}=room.market!
  const board=room.choices!
  const [draft,save]=useDraft(room)
  const selected=!reveal&&/^(?:[0-9]|1[0-5])$/.test(draft)?Number(draft):undefined
  const [help,toggle]=useState(retry)
  const pin=typeof room.answer==='number'?room.answer:selected
  const locked=room.answer!==undefined
  const lock=()=>{if(selected!==undefined&&!locked&&!busy)action({type:'answer',value:selected,round:room.round,stage:room.stage})}
  useLastCall(room,locked,lock)
  const commit=useVisibleAction<HTMLButtonElement>(selected!==undefined&&!locked)
  const count=room.market!.count??room.players.filter(p=>p.connected||p.answered).length
  const answers=Object.values(room.answers??{})
  const found=answers.filter(v=>v===room.correct).length
  const solved=found===count&&found>0
  const badge=reveal?(solved?'Map solved!':found+' of '+count+' pins correct'):retry?'One more try':
    host?size+' clues · Read in order':hints.length?'Read your clue out loud':'Listen to the clues and choose a stall'
  const lead=reveal?'Meet at '+board[room.correct!]:retry?'Compare clues again':'Where do we meet?'
  const marked=!host&&!reveal&&help&&!!hints.length
  return <section className={'market'+(reveal?' market-result':'')}>
    <div className="market-copy">
      {host||reveal?<><span className="kicker">{badge}</span><h1>{lead}</h1></>:<h1 className="kicker">{badge}</h1>}
      {!host&&reveal&&<p className="my-pin">{pin===room.correct?<><Check/>You found it</>:locked?'You pinned '+board[pin!]:'No pin this time'}</p>}
      {host&&!reveal&&readers?
        <ol className="market-readers" aria-label="Clue readers in order">
          {readers.map((group,i)=>{
            const names=group.map(id=>room.players.find(p=>p.id===id)?.name).filter(Boolean)
            return <li key={i}><span>{i+1}</span>
              {names.length?<div>{names.map((name,index)=><b key={index} title={name}>{name}{index<names.length-1?',':''}</b>)}</div>
                :<em>Shared on all phones</em>}
            </li>
          })}
        </ol>:null}
      {!!hints.length&&<div className="market-hints">
        {hints.map(({index,text,orphan})=>
          <div key={index}><span>{index+1}</span><div>{!reveal&&orphan&&<small>Extra clue</small>}{text}</div></div>)}
      </div>}
      {host&&!reveal&&<div className="market-pins"><MapPin/>{retry?'Everyone pins again.':'Everyone pins the stall that fits every clue.'}</div>}
      {!host&&!reveal&&!!hints.length&&<button className="text-button market-assist" aria-pressed={help} onClick={()=>toggle(!help)}>
        {help?<EyeOff/>:<Eye/>}{help?'Hide highlights':'Show possible stalls'}
      </button>}
    </div>
    <div className="market-map">
      <div className="market-grid" role="group" aria-label="Market stalls">
        {board.map((name,i)=>{
          const Icon=shops[name as keyof typeof shops]??Store
          const sign=signs?.[i]
          const winner=reveal&&i===room.correct
          const picked=!host&&i===pin
          const pins=reveal?answers.filter(a=>a===i).length:0
          const dim=marked&&hints.some(h=>!h.spots.includes(i))
          const label=[name,sign&&sign+' sign',winner&&'Meeting point',picked&&'Your pin',
            pins>0&&pins+(pins===1?' pin':' pins'),dim&&'Ruled out by your clue'].filter(Boolean).join(', ')
          return <button key={i} disabled={host||reveal||locked||busy} aria-pressed={host?undefined:picked} aria-label={label}
            className={[winner?'destination':'',picked?'pinned':'',dim?'unlikely':marked?'possible':''].join(' ')}
            onClick={()=>save(String(i))}>
            {sign&&<i className={'market-sign '+sign} aria-hidden="true">{sign==='star'?<Star/>:<Moon/>}</i>}
            <Icon aria-hidden="true"/>{name}
            {reveal&&pins>0?<span>{winner&&<Check/>}{pins}</span>:picked||winner?<span>{winner?<Check/>:<MapPin/>}</span>:null}
            {host&&pins<=4&&<Voters room={room} value={i} label="Pinned by"/>}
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
