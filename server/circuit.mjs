import {circuitWords as words} from './decks/circuit.mjs'
import {shuffle,randomInt} from './deal.mjs'
import {check} from './validation.mjs'

// A tile is a directed edge between the two letters on its ends. Build
// three loops from one shared letter so the whole board is always solvable
// from any start tile, while the connecting choices can differ by player.
const edges=new Map()
const adjacency=new Map()
for(const [i,word] of words.entries()){
  const start=word[0],end=word.at(-1)
  if(!edges.has(start+end))edges.set(start+end,[])
  edges.get(start+end).push(i)
  if(!adjacency.has(start))adjacency.set(start,new Set())
  adjacency.get(start).add(end)
}

const plans=[]
for(const [anchor,first] of adjacency) {
  const loops=[]
  for(const a of first){
    if(a===anchor)continue
    for(const b of adjacency.get(a)??[]){
      if(b===anchor||b===a||!edges.has(b+anchor))continue
      loops.push([anchor+a,a+b,b+anchor])
    }
  }
  for(const firstLoop of loops){
    const choices=loops.filter(entry=>!entry.some(pair=>firstLoop.includes(pair)))
    if(choices.length<2)continue
    for(const step of [1,3,7]){
      const second=choices[step%choices.length]
      const rest=choices.filter(entry=>!entry.some(pair=>second.includes(pair)))
      if(!rest.length)continue
      const third=rest[(step*3)%rest.length]
      plans.push([...firstLoop,...second,...third])
    }
  }
}

export function circuitDeal(room) {
  const old=room.history?.circuit
  const draws=old?.draws.slice()??Array(words.length).fill(0)
  const recent=new Set(old?.recent)
  let winner,cost=Infinity
  const rank=i=>draws[i]+(recent.has(i)?12:0)
  // Prefer paths that avoid recently seen tiles and give rarer words a turn.
  for(let turn=0;turn<16;turn++){
    const path=[]
    let penalty=0
    for(const pair of plans[randomInt(plans.length)]){
      const bank=edges.get(pair)
      const minimum=Math.min(...bank.map(rank))
      const options=bank.filter(i=>rank(i)===minimum)
      path.push(options[randomInt(options.length)])
      penalty+=minimum
    }
    if(penalty<cost){winner=path;cost=penalty}
    if(!cost)break
  }
  for(const i of winner)draws[i]++
  room.history.circuit={draws,recent:[...(old?.recent??[]),...winner].slice(-54)}
  const board=shuffle(winner)
  return {words:board.map(i=>words[i]),example:winner.map(i=>board.indexOf(i)).join('')}
}

export function validatePath(card,value) {
  check(typeof value==='string' && /^[0-8]{2,9}$/.test(value) && new Set(value).size===value.length,'Use each tile once and link at least two words.')
  for(let i=1;i<value.length;i++){
    check(card.words[value[i-1]].at(-1)===card.words[value[i]][0],'Start each word with the previous word’s last letter.')
  }
}

const links=path=>Array.from(path.slice(1),(_,i)=>path.slice(i,i+2))
export function scorePaths(room) {
  const submitted=room.players.filter(p=>p.answer!==undefined)
  const counts=new Map()
  for(const p of submitted) {
    for(const link of links(p.answer))counts.set(link,(counts.get(link)??0)+1)
  }
  const eligible=submitted.length>1
  room.card.rare=eligible?[...counts].filter(([,n])=>n===1).map(([key])=>key):[]
  const rare=new Set(room.card.rare)
  for(const p of submitted) {
    p.gain=links(p.answer).reduce((sum,link)=>sum+100+(rare.has(link)?50:0),0)
    if(p.answer.length===9)p.gain+=200
  }
}
