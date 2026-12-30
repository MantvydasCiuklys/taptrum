// Floor 0 is always the lobby. A zero limit means everyone fits.
export function fareBonus(stop, riders) {
  const deal = stop.deal
  if (!deal || (stop.limit && riders > stop.limit)) return 0
  const earned = deal.kind === 'crowd' ? riders >= deal.count : riders === deal.count
  return earned ? deal.bonus : 0
}

export function liftPayout(floors, answers, floor) {
  const stop = floors[floor]
  if (!stop) return 0
  const riders = answers.filter(id => id === floor).length
  return stop.limit && riders > stop.limit ? 0 : stop.points + fareBonus(stop, riders)
}
