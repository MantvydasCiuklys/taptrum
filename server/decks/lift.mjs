// The lobby is safe, the roof is scarce. On a larger table, add another
// middle stop rather than asking ten friends to compete for a single spot.
const venues = [
  ['Bowling', 'Karaoke'], ['Arcade', 'Hot tub'], ['Cinema', 'Disco'],
  ['Brunch', 'Pool bar'], ['Spa', 'Jazz club'], ['Buffet', 'Sky bar'],
  ['Mini golf', 'Sauna'], ['Comedy', 'Afterparty'], ['Gym', 'Sushi bar'],
  ['Cafe', 'Magic show'], ['Lounge', 'Game room'], ['Diner', 'Dance club'],
]

// Each trip has a different tradeoff. Some make the lobby compelling,
// others pay a premium for avoiding the crowd on a middle floor.
const fares = [
  [200, 400, 700, 1000], [300, 500, 700, 900],
  [200, 500, 800, 1200], [300, 600, 800, 1000],
  [250, 450, 750, 1100], [350, 500, 800, 1200],
  [250, 550, 850, 1000], [200, 450, 650, 900],
]

export const trips = venues.flatMap((_,hotel) => fares.map((_,rate) => ({ hotel, rate })))

export function liftTrip({ hotel, rate }, count, double) {
  const [mid, high] = venues[hotel]
  const [lobby, lower, upper, top] = fares[rate].map(value => double ? value * 2 : value)
  const roof = count >= 10 ? 2 : 1
  const floors = [{ name:'Lobby', limit:0, points:lobby }]
  if (count < 6) {
    floors.push({ name:mid, limit:2, points:lower })
  } else {
    floors.push({ name:mid, limit:Math.floor(count * .5), points:lower })
    floors.push({ name:high, limit:Math.max(2, Math.floor(count * .3)), points:upper })
  }
  floors.push({ name:'Rooftop', limit:roof, points:top })
  return { hotel, rate, double, floors }
}
