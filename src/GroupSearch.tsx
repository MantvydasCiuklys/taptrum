import {useRef} from 'react'
import {Search,X} from 'lucide-react'

type Props={query:string;change:(query:string)=>void;nights?:boolean}

export function GroupSearch({query,change,nights}:Props){
  const input=useRef<HTMLInputElement>(null)
  return <div className="night-search group-search">
    <Search/>
    <input type="search" ref={input} autoComplete="off"
      aria-label={nights?'Find a past night':'Find a saved player'}
      placeholder={nights?'Game, player or date':'Search names'}
      value={query} onChange={e=>change(e.target.value)}/>
    {query&&<button className="icon" aria-label={nights?'Clear night search':'Clear player search'}
      onClick={()=>{change('');input.current?.focus()}}><X/></button>}
  </div>
}
