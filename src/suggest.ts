import {games, gameIds} from './games'
import {restore,store} from './preferences'
import {suggestion} from './discovery'
import type {Game} from './protocol'

// Each device keeps one small draw pile. Narrowing a search should not
// shuffle games we just showed back into the wider selection.
type Pile={seen:Game[]; last?:Game}
let memory:Pile={seen:[]}
export function suggestNext(choices:Game[],played:Game[],preview?:Game){
  if(!choices.length)return
  const saved=restore<Pile>('suggested',memory)
  const seen=new Set(Array.isArray(saved?.seen)?saved.seen.filter(id=>gameIds.includes(id)):[])
  if(preview)seen.add(preview)
  const last=preview??saved?.last
  if(choices.every(id=>seen.has(id))){
    for(const id of choices)seen.delete(id)
  }
  const fresh=choices.filter(id=>!seen.has(id))
  const pool=fresh.length>1?fresh.filter(id=>id!==last):fresh
  const newToYou=pool.filter(id=>!played.includes(id))
  const available=newToYou.length?newToYou:pool
  const different=available.filter(id=>!last||games[id].tags[0]!==games[last]?.tags[0])
  const next=suggestion(different.length?different:available)
  seen.add(next)
  memory={seen:[...seen],last:next}
  store('suggested',memory)
  return next
}
