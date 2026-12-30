// Catching a wake carries any boat this far in total. Slow boats gain the
// most, so playing the top speed every leg isn't the best plan.
export const wakeRide = 12

// Take one snapshot of every stop before applying any boost. A single
// qualifying wake is enough, and a boat that missed the leg makes none.
export function raceLeg(boats, picks, ferryStop) {
  const stops = boats.map(({id, position}) => {
    const speed = picks[id] ?? 0
    return {id, speed, stop:position + speed}
  })
  const moving = new Set(stops.filter(b => b.speed).map(b => b.stop))
  if (ferryStop !== undefined) moving.add(ferryStop)
  return stops.map(({id, speed, stop}) => {
    const boost = speed && moving.has(stop + 1) ? wakeRide - speed : 0
    return {id, speed, stop, boost, to:stop + boost}
  })
}
