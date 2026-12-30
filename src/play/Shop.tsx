import {useState} from 'react'
import {Apple,ArrowRight,Check,CheckCircle2,ChevronLeft,ChevronRight,Clock3,Gamepad2,Gift,House,Plane,Store,Tag} from 'lucide-react'
import {itemArt,objectLabel} from '../../shared/shelf.mjs'
import {section,shopBonus,shopValue} from '../../shared/shop.mjs'
import {Face,type Props} from '../players'
import type {Room,Shop as WindowStock,Stock} from '../protocol'
import {useDraft} from './useDraft'
import {useDisplayPages} from './useDisplayPages'
import {useLastCall} from './useLastCall'
import './shop.css'

type View={room:Room}
const categories={
  travel:{label:'Travel',Icon:Plane},
  leisure:{label:'Play',Icon:Gamepad2},
  home:{label:'Home',Icon:House},
  curios:{label:'Gifts',Icon:Gift},
  snacks:{label:'Food',Icon:Apple},
}
const theme=(card:Stock)=>' shop-'+section(card.item)
const points=(n:number)=>n+(n===1?' pt':' pts')

function Category({card}:{card:Stock}){
  const {label,Icon}=categories[section(card.item)]
  return <span className="shop-category"><Icon aria-hidden="true"/>{label}</span>
}

function Image({card}:{card:Stock}){
  return <img className="shop-art" src={itemArt(card.item)} alt="" draggable={false}/>
}

function Price({card}:{card:Stock}){
  return <b className="shop-price" role="img" aria-label={'Price '+card.price}>{card.price}</b>
}

function Awning(){
  return <div aria-hidden="true" className="shop-awning">{Array.from({length:11},(_,i)=><i key={i}/>)}</div>
}

function Trader({room,id}:{room:Room;id:string}){
  const player=room.players.find(p=>p.id===id)
  return player?<Face player={player} small/>:<span className="face">Guest</span>
}

function Next({room,id}:{room:Room;id:string}){
  const {traders}=room.shop!
  const next=traders[(traders.indexOf(id)+1)%traders.length]
  return <bdi>{room.players.find(p=>p.id===next)?.name??'the next player'}</bdi>
}

function AutoNotice({room}:View){
  const auto=room.shop!.auto
  if(!auto?.length)return null
  return <p className="shop-auto"><Clock3/>{auto.length===1?'Pick '+auto[0]+' was automatic.':
    auto.length===3?'All three picks were automatic.':'Picks '+auto.join(' and ')+' were automatic.'}</p>
}

function Rules(){
  return <p className="shop-rules">Same category <span>Pair <b>+3</b></span><span>Trio <b>+9</b></span></p>
}

// The shared display only reads the public rotation and readiness flags.
function Street({room}:View){
  const {pick,traders}=room.shop!
  const last=pick===3
  const watching=room.me!=='host'&&!traders.includes(room.me)
  return <div className="shop-street">
    <header>
      <h1>{watching?'Shops in progress':last?'Pick your last item':'Keep one, pass the rest'}</h1>
      <p>{watching?room.round<room.total?'You’ll get a tray next round.':'Watch the last shops fill up.':
        last?'Choose one of the last two items to finish your shop.':
        'Choose one item on your phone. The trays pass automatically.'}</p>
    </header>
    <div className="shop-stalls" data-count={traders.length} role="group" aria-label="Shops in passing order">
      {traders.map(id=>{
        const ready=room.players.find(player=>player.id===id)?.answered
        return <div key={id} className={'shop-stall'+(ready?' ready':'')}>
          <Awning/>
          <div>
            <Trader room={room} id={id}/>
            <span className="shop-state">{ready?<Check aria-label="Picked"/>:<Clock3 aria-label="Choosing"/>}</span>
          </div>
          <p>{last?ready?'Shop full':'Final pick':<><ArrowRight/>To <Next room={room} id={id}/></>}</p>
        </div>
      })}
    </div>
    <div className="shop-key"><p><Tag/>Price tags add up</p><Rules/></div>
  </div>
}

function Inventory({stock}:{stock:Stock[]}){
  return <div className="shop-inventory">
    <span><Store/>Your shop <b>{points(shopValue(stock))}</b></span>
    {stock.map(card=><div key={card.item} className={'shop-kept'+theme(card)} title={objectLabel(card.item)}>
      <Image card={card}/><Category card={card}/><Price card={card}/>
    </div>)}
  </div>
}

function Tray({room,action,busy}:Props){
  const [draft,save]=useDraft(room)
  const selected=/^[0-3]$/.test(draft)?Number(draft):undefined
  const {pick,tray=[],stock=[]}=room.shop!
  const locked=typeof room.answer==='number'
  const index=locked?Number(room.answer):selected
  const choice=index===undefined?undefined:tray[index]
  const lock=()=>{if(choice&&index!==undefined&&!locked&&!busy)action({type:'answer',round:room.round,value:index})}
  useLastCall(room,locked,lock)
  const value=shopValue(stock)
  const bonus=shopBonus(stock)
  const total=choice?shopValue([...stock,choice]):value
  const gain=total-value
  return <div className="shop-pick" data-pick={pick}>
    <header>
      <h1>{locked?'Waiting for picks':pick===3?'Pick your last item':'Choose one item'}</h1>
      <p>{pick===3?locked?'Your shop is full.':'One more item fills your shop.':
        <>The rest pass to <Next room={room} id={room.me}/>.</>}</p>
    </header>
    {stock.length>0&&<Inventory stock={stock}/>}
    <AutoNotice room={room}/>
    <div className="shop-tray" role="group" aria-label={locked?'Your tray':'Choose an item to keep'}>
      {tray.map((card,i)=>{
        const extra=shopBonus([...stock,card])-bonus
        const chosen=index===i
        const label=[objectLabel(card.item),categories[section(card.item)].label,'price '+card.price]
        if(extra)label.push(extra+' extra bonus points')
        return <button key={card.item} className={'shop-item'+theme(card)} disabled={busy||locked}
          aria-label={label.join(', ')} aria-pressed={chosen} onClick={()=>save(String(i))}>
          <Price card={card}/>
          {chosen&&<span className="shop-selected"><Check/></span>}
          <Image card={card}/>
          <strong>{objectLabel(card.item)}</strong>
          <span className="shop-section"><Category card={card}/>
            {extra>0&&<b role="img" aria-label={extra+' extra bonus points'}>+{extra}</b>}
          </span>
        </button>
      })}
    </div>
    <div className="shop-decision" aria-live="polite">
      {choice&&stock.length?<p className="shop-preview">
        Price {choice.price}{gain>choice.price&&<> + {gain-choice.price} bonus</>}<ArrowRight/>Shop total <b>{points(total)}</b>
      </p>:<Rules/>}
      {locked?<p className="shop-locked" role="status"><CheckCircle2/>{choice&&objectLabel(choice.item)} kept · +{points(gain)}</p>:
        <button className="primary" disabled={busy||!choice} onClick={lock}>Keep item{choice&&<> · +{points(gain)}</>}<Check/></button>}
    </div>
  </div>
}

function Receipt({room,shop}:{room:Room;shop:WindowStock}){
  const {id,stock,bonus}=shop
  const gain=shopValue(stock)
  const mine=id===room.me
  return <article className="shop-receipt">
    <Awning/>
    <header>
      <Trader room={room} id={id}/>
      {mine&&!room.practice&&<small>You</small>}
      {room.display&&bonus>0&&<b className="shop-bonus">{bonus===9?'Trio':'Pair'} +{bonus}</b>}
      <strong>+{points(gain)}</strong>
    </header>
    <div className="shop-display">
      {stock.map(card=><div key={card.item} className={'shop-window'+theme(card)}>
        <div><Image card={card}/><Price card={card}/></div>
        <strong>{objectLabel(card.item)}</strong>
        <Category card={card}/>
      </div>)}
    </div>
    {!room.display&&<footer>
      <span><Tag/>Prices {gain-bonus}</span>
      {bonus?<b>{bonus===9?'Trio':'Pair'} bonus +{bonus}</b>:<span>No bonus</span>}
    </footer>}
  </article>
}

function Reveal({room}:View){
  const shops=[...(room.shop!.shops??[])].sort((a,b)=>shopValue(b.stock)-shopValue(a.stock))
  const host=room.me==='host'
  const pageSize=room.display&&room.tvDistance?4:host?6:1
  const tv=useDisplayPages(room,shops,pageSize,4200)
  const pages=Math.ceil(shops.length/pageSize)
  const [page,show]=useState(()=>host?0:Math.max(0,shops.findIndex(shop=>shop.id===room.me)))
  const visible=room.display?tv.visible:shops.slice(page*pageSize,(page+1)*pageSize)
  const mine=visible[0]?.id===room.me
  return <div className="shop-reveal">
    {room.display?<h1 className="shop-page-heading">Shop windows{pages>1&&' · '+(tv.index+1)+' / '+pages}</h1>:<header>
      <h1>{host?'Shop windows':mine?'Your shop':'Shop windows'}</h1>
      {pages>1&&<div className="shop-pages">
        <button className="icon" aria-label={host?'Previous shops':'Previous shop'} onClick={()=>show((page+pages-1)%pages)}><ChevronLeft/></button>
        <span>{page+1} / {pages}</span>
        <button className="icon" aria-label={host?'Next shops':'Next shop'} onClick={()=>show((page+1)%pages)}><ChevronRight/></button>
      </div>}
    </header>}
    <div className="shop-windows" data-count={room.display&&pages>1?pageSize:visible.length} aria-live="polite">
      {visible.map(shop=><Receipt key={shop.id} room={room} shop={shop}/>)}
    </div>
    {mine&&<AutoNotice room={room}/>}
  </div>
}

export default function Shop(props:Props){
  const {room}=props
  if(!room.shop)return null
  const skipped=room.phase==='reveal'&&room.players.every(p=>p.gain===0)
  return <section className="shop-stage">
    {skipped?<header role="status">
      <h1>No picks this round</h1>
      <p>Every pick was automatic, so nobody scored.</p>
    </header>:room.phase==='reveal'?<Reveal room={room}/>:room.me==='host'||!room.shop.tray?
      <Street room={room}/>:<Tray key={room.shop.pick} {...props}/>}
  </section>
}
