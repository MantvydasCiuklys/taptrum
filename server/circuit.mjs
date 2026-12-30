import { circuitWords as words } from './decks/circuit.mjs'
import { shuffle, randomInt } from './deal.mjs'
import { check } from './validation.mjs'

// Each word connects its first letter to its last. Splice smaller loops
// into a closed path so that any of its nine words can be the start.
const edges = new Map()
for (const [i, word] of words.entries()) {
  const pair = word[0] + word.at(-1)
  if (!edges.has(pair)) edges.set(pair, [])
  edges.get(pair).push(i)
}

// Find cycles of one to four letters. Include self-links (like "arena")
// and words that need a longer route to get back to their first letter.
function buildPlans() {
  const next = new Map()
  const loops = new Map()
  for (const [a,b] of edges.keys()) {
    if (!next.has(a)) next.set(a, [])
    next.get(a).push(b)
  }
  for (const start of next.keys()) {
    const bySize = [[], [], [], [], []]
    function visit(path) {
      const last = path.at(-1)
      if (edges.has(last + start)) {
        const pairs = [...path].map((c, i) => c + (path[i+1] ?? start))
        bySize[path.length].push(pairs)
      }
      if (path.length < 4) {
        for (const letter of next.get(last) ?? []) if (!path.includes(letter)) visit(path + letter)
      }
    }
    visit(start)
    loops.set(start, bySize)
  }

  // A few alternatives for every starting loop. Change the junctions as
  // well as the letters, and keep pairs distinct to avoid duplicate words.
  function splice(path, size, start) {
    for (let step = 0; step < path.length; step++) {
      const at = (start + step) % path.length
      const candidates = loops.get(path[at][0])[size]
      for (let i = 0; i < candidates.length; i++) {
        const loop = candidates[(start * 17 + i) % candidates.length]
        if (loop.some(pair => path.includes(pair))) continue
        path.splice(at, 0, ...loop)
        return
      }
    }
  }

  // The lengths of the remaining loops must add up to nine minus the
  // first loop's length. Four-letter loops are ten times as numerous as
  // the others, so take a spread of them rather than biasing every board.
  const tails = [[], [[4,4],[3,3,2]], [[3,4],[3,2,2]], [[3,3],[4,2],[3,2,1]], [[3,2],[4,1]]]
  const plans = []
  let cursor = 0
  for (const bySize of loops.values()) {
    for (const first of bySize.flat()) {
      if (first.length === 4 && ++cursor % 11) continue
      for (const sizes of tails[first.length]) {
        const path = first.slice()
        for (const size of sizes) splice(path, size, cursor++)
        if (path.length === 9) plans.push(path)
      }
    }
  }
  return plans
}

let plans

export function circuitDeal(room) {
  plans ??= buildPlans()
  const old = room.history?.circuit
  const draws = old?.draws.slice() ?? Array(words.length).fill(0)
  const recent = new Set(old?.recent)
  const rank = i => draws[i] + (recent.has(i) ? 12 : 0)
  const costs = new Map()
  function cost(pair) {
    if (!costs.has(pair)) costs.set(pair, Math.min(...edges.get(pair).map(rank)))
    return costs.get(pair)
  }
  let winner, best = Infinity
  // Prefer fresh words. Only pick the nine actual words once the plan is
  // chosen, so a long history doesn't need a random draw per candidate tile.
  for (let turn = 0; turn < 80; turn++) {
    const path = plans[randomInt(plans.length)]
    let penalty = 0
    for (const pair of path) {
      penalty += cost(pair)
      if (penalty >= best) break
    }
    if (penalty < best) { winner = path; best = penalty }
    if (!best) break
  }
  const ids = winner.map(pair => {
    const options = edges.get(pair).filter(i => rank(i) === cost(pair))
    return options[randomInt(options.length)]
  })
  for (const i of ids) draws[i]++
  room.history.circuit = { draws, recent: [...(old?.recent ?? []), ...ids].slice(-54) }
  const board = shuffle(ids)
  return { words: board.map(i => words[i]), example: ids.map(i => board.indexOf(i)).join('') }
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
