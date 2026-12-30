// Keep only a shuffled bag of numeric IDs on this device. Validate everything
// coming back from storage and fall back to memory in a restricted browser.
type Draw={remaining:number[];last:number;size:number}
const bags=new Map<string,Draw>()
// A second tab can play the same pack while this one is in the background.
if(typeof window!=='undefined')window.addEventListener('storage',event=>{
  if(event.key===null)bags.clear()
  else bags.delete(event.key)
})
function valid(input:Draw,size:number){
  return Number.isInteger(input?.size)&&input.size>0&&input.size<=size&&Array.isArray(input.remaining)&&
    input.remaining.length<input.size&&input.remaining.length===new Set(input.remaining).size&&
    !input.remaining.includes(input.last)&&
    [...input.remaining,input.last].every(n=>Number.isInteger(n)&&n>=0&&n<input.size)
}
function shuffle(left:number[]){
  for(let i=left.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    const value=left[i]
    left[i]=left[j]
    left[j]=value
  }
  return left
}
export function draw<T>(name:string,items:T[],played?:Set<T>):T{
  const key='taptrum-pocket-'+name
  const size=items.length
  let bag=bags.get(key)
  if(!bag)try{
    const saved=JSON.parse(localStorage.getItem(key)??'null')
    if(valid(saved,size))bag=saved
  }catch{/* In-memory bag. */}
  if(bag&&bag.size<size){
    // An updated pack adds cards without putting spent ones back in play.
    for(let i=bag.size;i<size;i++)bag.remaining.push(i)
    shuffle(bag.remaining)
    bag.size=size
  }
  // A second tab can finish a shuffle while a long turn is still in play.
  // Never hand back a card from this turn, even if only those are left.
  if(!bag?.remaining.length||bag.size!==size||
    (played&&bag.remaining.every(index=>played.has(items[index])))){
    const left=shuffle(Array.from({length:size},(_,i)=>i))
    if(size>1&&left[size-1]===bag?.last)left.reverse()
    bag={remaining:left,last:-1,size}
  }
  // A game may straddle a shuffle. Keep all cards already seen in this
  // game for a later turn, even if they are first in the new bag.
  let index=bag.remaining.length-1
  if(played){
    while(index>0&&played.has(items[bag.remaining[index]]))index--
  }
  bag.last=bag.remaining.splice(index,1)[0]
  played?.add(items[bag.last])
  bags.set(key,bag)
  try{localStorage.setItem(key,JSON.stringify(bag))}catch{/* Already remembered. */}
  return items[bag.last]
}
