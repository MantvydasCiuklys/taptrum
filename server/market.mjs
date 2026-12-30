import {shuffle,take,randomInt} from './deal.mjs'
import {stalls} from '../shared/market.mjs'
import {check} from './validation.mjs'

const spots=Array.from({length:16},(_,i)=>i)
const row=i=>i>>2
const col=i=>i%4
const bit=i=>1<<i
const all=65535
const online=p=>!!p.socket||p.connected===true

// A clue is a 16-bit set of possible places. New maps get different stalls,
// so a player can read a natural instruction instead of a coordinate.
function candidates(board,answer) {
  const available=new Map()
  function add(text,filter,kind=text) {
    if(!filter(answer))return
    const matches=spots.filter(filter)
    if(matches.length<3||matches.length>12)return
    const mask=matches.reduce((m,p)=>m|bit(p),0)
    if(!available.has(mask)||randomInt(3)===0)available.set(mask,{text,mask,kind})
  }
  add('It’s one of the four corner stalls.',p=>[0,3,12,15].includes(p))
  add('It’s one of the middle four stalls.',p=>[5,6,9,10].includes(p))
  add('It’s along the outer edge, but not a corner.',p=>[1,2,4,7,8,11,13,14].includes(p))
  add('It’s on the outside edge of the market.',p=>![5,6,9,10].includes(p))
  add('It’s in the top two rows.',p=>row(p)<2)
  add('It’s in the bottom two rows.',p=>row(p)>1)
  add('It’s in one of the middle two columns.',p=>col(p)===1||col(p)===2)
  add('It’s in one of the middle two rows.',p=>row(p)===1||row(p)===2)
  add('It’s in the left half of the market.',p=>col(p)<2)
  add('It’s in the right half of the market.',p=>col(p)>1)
  for(const a of spots) {
    if(a===answer)continue
    const name=board[a]
    const dx=p=>Math.abs(col(a)-col(p))
    const dy=p=>Math.abs(row(a)-row(p))
    add('It’s in the same row as '+name+'.',p=>row(p)===row(a)&&p!==a,'row')
    add('It’s in the same column as '+name+'.',p=>col(p)===col(a)&&p!==a,'column')
    add('It’s one row above or below '+name+'.',p=>dy(p)===1,'next row')
    add('It’s one column to either side of '+name+'.',p=>dx(p)===1,'next column')
    add('It’s in the same row or column as '+name+'.',p=>(dx(p)===0||dy(p)===0)&&p!==a,'line')
    add('It’s exactly two steps from '+name+'. No diagonal steps.',p=>dx(p)+dy(p)===2,'two steps')
    add('It’s exactly three steps from '+name+'. No diagonal steps.',p=>dx(p)+dy(p)===3,'three steps')
    add('It touches '+name+', even if only at a corner.',p=>Math.max(dx(p),dy(p))===1,'touching')
    add('It’s on a diagonal through '+name+'.',p=>dx(p)===dy(p)&&p!==a,'diagonal')
  }
  return shuffle([...available.values()])
}

function uniqueClues(board,answer,n,easy) {
  const pool=candidates(board,answer)
  const target=bit(answer)
  const combine=clues=>clues.reduce((m,c)=>m&c.mask,all)
  let budget, varied
  // Each added clue has to rule something out. Removing any one of the
  // chosen clues must leave more than one candidate, even in a large group.
  function pick(picked,index,remaining) {
    if(picked.length===n)return remaining===target?picked:undefined
    if(remaining===target||--budget<0)return
    for(let i=index;i<pool.length&&budget>=0;i++) {
      const clue=pool[i]
      const mask=remaining&clue.mask
      if(mask===remaining||varied&&picked.some(c=>c.kind===clue.kind))continue
      const next=[...picked,clue]
      if(picked.some(c=>combine(next.filter(x=>x!==c))===mask))continue
      const result=pick(next,i+1,mask)
      if(result)return result
    }
  }
  if(!easy||n>2) {
    // Different kinds of clues are more fun to compare. Repeat a kind only
    // where the map needs it.
    for(varied of [true,false]) {
      budget=2200
      const chosen=pick([],0,all)
      if(chosen)return shuffle(chosen)
    }
  }
  // An introductory two-player puzzle, also a bounded fallback.
  const rowHint=pool.find(c=>c.text.startsWith('It’s in the same row as'))
  const columnHint=pool.find(c=>c.text.startsWith('It’s in the same column as'))
  return shuffle([rowHint,columnHint])
}

export function marketDeal(room){
  const [target]=take(room,1)
  const others=shuffle(stalls.filter(stall=>stall!==target)).slice(0,spots.length-1)
  const board=shuffle([target,...others])
  const correct=board.indexOf(target)
  const active=room.players.filter(online)
  const n=Math.max(2,Math.min(active.length,4))
  const clues=uniqueClues(board,correct,n,room.round===1)
  const seats=Object.fromEntries(shuffle(active).map((player,i)=>[player.id,i%clues.length]))
  return {board,correct,clues,seats,stage:'pin'}
}

export function marketView(room,seat,reveal){
  const {board,correct,clues,seats,stage}=room.card
  const mine=seats[seat.id]
  const available=room.players.filter(online).map(p=>seats[p.id])
  const hints=clues.flatMap(({text,mask},index)=>{
    // If the only reader loses their connection, keep the map solvable.
    const orphan=!available.includes(index)
    if(!reveal&&index!==mine&&!orphan)return []
    return [{text,index,orphan,spots:spots.filter(i=>mask&bit(i))}]
  })
  const market={size:clues.length,hints}
  const view={choices:board,market,stage,team:room.team}
  if(reveal){
    view.correct=correct
    market.count=room.card.count
  }
  return view
}

export function marketSubmit(value){
  check(Number.isInteger(value)&&value>=0&&value<16,'Pick a stall on the map.')
}

export function shouldRetry(room){
  const {card}=room
  // A locked pin still counts if its owner has disconnected.
  if(card.stage!=='pin'||!room.players.some(p=>p.answer!==undefined&&p.answer!==card.correct))return false
  card.stage='retry'
  for(const p of room.players)p.answer=undefined
  room.extensions=0
  return true
}

export function marketScore(room){
  const active=room.players.filter(p=>online(p)||p.answer!==undefined)
  const pins=active.filter(p=>p.answer===room.card.correct).length
  room.card.count=active.length
  room.team??={hits:0,total:0,perfect:0}
  room.team.hits+=pins
  room.team.total+=active.length
  if(pins===active.length&&pins>0)room.team.perfect++
}
