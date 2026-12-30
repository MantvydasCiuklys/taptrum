// The same circular-neighbor test drives scoring and a private offer preview.
// Only the player's own goal and the public seating plan are needed.
export function tableMet(seats, { pair, together }) {
  const gap = Math.abs(seats.indexOf(pair[0]) - seats.indexOf(pair[1]))
  return (gap === 1 || gap === seats.length - 1) === together
}

export function swappedSeats(seats, a, b) {
  return seats.map(id => id === a ? b : id === b ? a : id)
}
