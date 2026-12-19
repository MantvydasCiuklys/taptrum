// Take one snapshot of every stop before applying any boost. A single
// qualifying wake is enough, and a boat that missed the leg makes none.
export function raceLeg(boats, picks) {
  const stops = boats.map(({id, position}) => {
    const speed = picks[id] ?? 0
    return {id, speed, stop:position + speed}
  })
  const moving = new Set(stops.filter(b => b.speed).map(b => b.stop))
  return stops.map(({id, speed, stop}) => {
    const boost = moving.has(stop + 1) ? speed : 0
    return {id, speed, stop, boost, to:stop + boost}
  })
}
