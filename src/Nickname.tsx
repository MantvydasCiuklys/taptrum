import {useId,useRef,useState} from 'react'
import {Dices} from 'lucide-react'

const first='Neon Cosmic Polar Retro Lucky Wild Bold Royal Bright Swift Solar Lunar Cozy Chill Mint Gold Amber Silver Indigo Turbo Sunny Stormy Epic Blue Quiet Velvet Electric Tiny Magic Ultra Nova Jazzy'.split(' ')
const last='Fox Panda Tiger Otter Koala Comet Finch Orca Lynx Kiwi Robin Wolf Puffin Mango Peach Hawk Shark Falcon Owl Raven Maple Rocket Moon Jet Pixel Star Disco Gecko Wave Kite Moose Bee'.split(' ')
const count=first.length*last.length

type Props={
  name:string;change:(name:string)=>void;busy:boolean
  autoFocus?:boolean;other?:boolean;invalid?:boolean;problem?:string
  taken?:string[]
}

export function Nickname({name,change,busy,autoFocus,other,invalid,problem,taken=[]}:Props){
  const id=useId()
  const recent=useRef<string[]>([])
  const [suggestion,announce]=useState('')
  function suggest(){
    // Only use names already visible in the lobby. Joining never needs a
    // roster request, and the server still decides whether the name is free.
    const excluded=new Set([name,...taken,...recent.current].map(s=>s.trim().toLowerCase()))
    const start=Math.floor(Math.random()*count)
    for(let step=0;step<count;step++){
      const index=(start+step)%count
      const label=first[Math.floor(index/last.length)]+' '+last[index%last.length]
      if(excluded.has(label.toLowerCase()))continue
      recent.current=[label,...recent.current.slice(0,31)]
      change(label)
      announce(label)
      break
    }
  }
  return <div className="name-field">
    <label htmlFor={id}>{other?'Join with another name':'Your name'}</label>
    <div className="name-slot">
      <input id={id} className="name-input" aria-invalid={invalid||undefined} aria-describedby={problem}
        autoFocus={autoFocus} maxLength={16} placeholder="Enter your name" enterKeyHint="go"
        autoComplete="nickname" autoCorrect="off" spellCheck={false} value={name}
        onChange={e=>{announce('');change(e.target.value)}}/>
      <button disabled={busy} type="button" aria-label="Suggest a nickname" title="Suggest a nickname" onClick={suggest}>
        <Dices aria-hidden/>
      </button>
      <span role="status">{suggestion}</span>
    </div>
  </div>
}
