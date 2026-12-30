const lines=[
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6],
]
export function completed(marked) {
  const selected=new Set(marked)
  return lines.filter(line=>line.every(slot=>selected.has(slot)))
}

// Each slot appears once even when it would close two or more lines.
export function oneAway(marked) {
  const selected=new Set(marked)
  const chances=new Set()
  for(const line of lines){
    const open=line.filter(slot=>!selected.has(slot))
    if(open.length===1)chances.add(open[0])
  }
  return chances
}
