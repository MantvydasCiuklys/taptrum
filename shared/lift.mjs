// Floor 0 is always the lobby. A zero limit means everyone fits.
export function liftPayout(floors, answers, floor) {
  const stop = floors[floor]
  if (!stop) return 0
  const riders = answers.filter(id => id === floor).length
  return stop.limit && riders > stop.limit ? 0 : stop.points
}
