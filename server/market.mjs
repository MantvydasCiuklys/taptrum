import {shuffle,take,randomInt} from './deal.mjs'
import {stalls} from '../shared/market.mjs'
import {check} from './validation.mjs'

const spots=Array.from({length:16},(_,i)=>i)
const row=i=>i>>2
const col=i=>i%4
const bit=i=>1<<i
const all=65535
const online=p=>p.token!==null&&(!!p.socket||p.connected===true)

// A clue is the set of stalls it leaves in play. Different readers need
// different evidence, even when two instructions describe the same set.
function candidates(board,answer,signs,recent,kinds) {
  const available=new Map()
  let anchor
  function add(text,filter,kind=text) {
    if(!filter(answer))return
    const matches=spots.filter(filter)
    if(matches.length<3||matches.length>12)return
    const mask=matches.reduce((m,p)=>m|bit(p),0)
    const old=available.get(mask)
    const repeat=recent.includes(text)
    if(!old||(old.repeat!==repeat?old.repeat:randomInt(3)===0)){
      available.set(mask,{text,mask,kind,repeat,anchor})
    }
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
  add('Skip all four corners.',p=>![0,3,12,15].includes(p),'corner')
  for(const [i,corner] of ['top-left','top-right','bottom-left','bottom-right'].entries()) {
    add('Skip the '+corner+' block of four stalls.',p=>2*(row(p)>>1)+(col(p)>>1)!==i,'quarter')
  }
  // Ignore spaces when counting letters on a sign such as Ice cream.
  const names=board.map(name=>name.toUpperCase().replaceAll(' ',''))
  add('The name starts with a letter from A to M.',p=>names[p][0]<='M','initial')
  add('The name starts with a letter from N to Z.',p=>names[p][0]>='N','initial')
  add('The stall name has at least six letters.',p=>names[p].length>=6,'length')
  add('The stall name has five letters or fewer.',p=>names[p].length<=5,'length')
  for(const letter of ['A','E','I','O','L','R','T']) {
    add('The stall name includes the letter '+letter+'.',p=>names[p].includes(letter),'letter')
    add('There’s no '+letter+' in the stall name.',p=>!names[p].includes(letter),'letter')
  }
  if(signs) {
    add('The stall has no star or moon.',p=>!signs[p],'sign')
    for(const sign of ['star','moon']) {
      add('The stall has a '+sign+'.',p=>signs[p]===sign,'sign')
      add('Skip every stall with a '+sign+'.',p=>signs[p]!==sign,'sign')
      const marked=spots.filter(i=>signs[i]===sign)
      add('It shares a side with a '+sign+' stall.',p=>marked.some(i=>
        Math.abs(col(p)-col(i))+Math.abs(row(p)-row(i))===1),'sign')
    }
  }
  for(const a of spots) {
    if(a===answer)continue
    anchor=a
    const name=board[a]
    const dx=p=>Math.abs(col(a)-col(p))
    const dy=p=>Math.abs(row(a)-row(p))
    add('It shares a row with '+name+'.',p=>row(p)===row(a)&&p!==a,'row')
    add('It shares a column with '+name+'.',p=>col(p)===col(a)&&p!==a,'column')
    add('It’s in the row just above or below '+name+'.',p=>dy(p)===1,'next row')
    add('It’s one column left or right of '+name+'.',p=>dx(p)===1,'next column')
    add('It shares a row or column with '+name+'.',p=>(dx(p)===0||dy(p)===0)&&p!==a,'line')
    add('It’s exactly two steps from '+name+'. No diagonal steps.',p=>dx(p)+dy(p)===2,'two steps')
    add('It’s exactly three steps from '+name+'. No diagonal steps.',p=>dx(p)+dy(p)===3,'three steps')
    add('It touches '+name+', even if only at a corner.',p=>Math.max(dx(p),dy(p))===1,'touching')
    add('Follow a diagonal from '+name+'.',p=>dx(p)===dy(p)&&p!==a,'diagonal')
    add('It’s in a row above '+name+'.',p=>row(p)<row(a),'above')
    add('It’s in a row below '+name+'.',p=>row(p)>row(a),'below')
    add('It’s in a column to the left of '+name+'.',p=>col(p)<col(a),'left')
    add('It’s in a column to the right of '+name+'.',p=>col(p)>col(a),'right')
    add('Skip the row and the column of '+name+'.',p=>dx(p)>0&&dy(p)>0,'cross')
    add('Skip '+name+' and all its neighbors, even diagonal ones.',p=>Math.max(dx(p),dy(p))>1,'apart')
    add('Skip '+name+' and all stalls sharing a side with it.',p=>dx(p)+dy(p)>1,'apart straight')
    add('Skip '+name+' and any diagonal through it.',p=>dx(p)!==dy(p),'off diagonal')
    add('It’s at least three steps from '+name+'. No diagonals.',p=>dx(p)+dy(p)>=3,'far')
    add('It’s one to three steps from '+name+'. No diagonals.',p=>dx(p)+dy(p)>0&&dx(p)+dy(p)<=3,'within')
    add('It’s one or two steps from '+name+'. No diagonals.',p=>dx(p)+dy(p)>0&&dx(p)+dy(p)<=2,'near')
    add('It’s in a different row from '+name+'.',p=>dy(p)>0,'skip row')
    add('It’s in a different column from '+name+'.',p=>dx(p)>0,'skip column')
  }
  const pool=shuffle([...available.values()])
  const priority=c=>c.repeat?3:c.kind==='sign'?0:kinds.includes(c.kind)?2:1
  return pool.sort((a,b)=>priority(a)-priority(b))
}

function size(mask){
  let n=0
  for(;mask;mask&=mask-1)n++
  return n
}

// Keep the beginner map independent of any other clue that happens to
// match those same three stalls, such as a letter in their names.
function crossing(board,answer,recent){
  function across(kind,axis){
    const line=spots.filter(i=>axis(i)===axis(answer))
    const options=shuffle(line.filter(i=>i!==answer)).map(anchor=>({
      kind,anchor,text:'It shares a '+kind+' with '+board[anchor]+'.',
      mask:line.filter(i=>i!==anchor).reduce((m,p)=>m|bit(p),0),
    }))
    return options.find(c=>!recent.includes(c.text))??options[0]
  }
  return shuffle([across('row',row),across('column',col)])
}

function uniqueClues(board,answer,n,signs,recent,kinds,easy) {
  if(easy&&n===2)return crossing(board,answer,recent)
  const pool=candidates(board,answer,signs,recent,kinds)
  const target=bit(answer)
  // Each clue must rule out at least one stall that would otherwise
  // fit every other clue. Keep those alternatives as the set grows.
  let budget
  function pick(picked,index,remaining,alternatives) {
    const needed=n-picked.length
    if(!needed)return remaining===target?picked:undefined
    for(let i=index;i<pool.length&&--budget>0;i++) {
      const clue=pool[i]
      if(clue.repeat)break
      const mask=remaining&clue.mask
      if(mask===remaining||size(mask)<needed)continue
      if(picked.some(c=>c.kind===clue.kind||clue.anchor!=null&&c.anchor===clue.anchor))continue
      if(alternatives.some(other=>!(other&clue.mask)))continue
      const next=alternatives.map(other=>other&clue.mask)
      next.push(remaining&~mask)
      const result=pick([...picked,clue],i+1,mask,next)
      if(result)return result
    }
  }
  // Bound the search on the room server. If a sixth hint would be
  // redundant, let two players compare the same clue instead.
  for(;n>=2;n--) {
    budget=16000
    const chosen=pick([],0,all,[])
    if(chosen)return shuffle(chosen)
  }
  return crossing(board,answer,recent)
}

export function marketDeal(room){
  const [target]=take(room,1)
  const others=shuffle(stalls.filter(stall=>stall!==target)).slice(0,spots.length-1)
  const board=shuffle([target,...others])
  const correct=board.indexOf(target)
  const active=room.players.filter(online)
  const n=Math.max(2,Math.min(active.length,6))
  // Every second map may use a visual clue. Marks never depend on
  // the destination, and the first map needs no new explanation.
  const signs=room.round%2===0?shuffle(spots.map(i=>i<4?'star':i<8?'moon':'')):undefined
  const recent=room.recentMarketClues??[]
  const clues=uniqueClues(board,correct,n,signs,recent,room.recentMarketKinds??[],room.round===1)
  room.recentMarketKinds=clues.map(c=>c.kind)
  room.recentMarketClues=[...recent,...clues.map(c=>c.text)].slice(-18)
  const seats=Object.fromEntries(shuffle(active).map((player,i)=>[player.id,i%clues.length]))
  return {board,correct,clues,seats,stage:'pin',signs:clues.some(c=>c.kind==='sign')?signs:undefined}
}

export function marketView(room,seat,reveal){
  const {board,correct,clues,seats,stage,signs}=room.card
  const active=room.players.filter(online)
  const mine=seats[seat.id]
  const playing=active.some(p=>p.id===seat.id)
  const readers=clues.map((_,i)=>active.filter(p=>seats[p.id]===i).map(p=>p.id))
  const hints=clues.flatMap(({text,mask},index)=>{
    // If an entire group disappears, share their clue with the remaining
    // phones. The screen only needs the names to call out in order.
    const orphan=readers[index].length===0
    if(!reveal&&(!playing||index!==mine&&!orphan))return []
    return [{text,index,orphan,spots:spots.filter(i=>mask&bit(i))}]
  })
  const market={size:clues.length,hints,signs,readers}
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
