// Groups are immutable after the first reveal. Keep distinct spellings
// so the room can see exactly which answers the host combined.
export function combineMatches(groups, indexes) {
  const selected = groups.filter((_, i) => indexes.includes(i))
  const combined = {
    text: selected[0].text,
    ids: selected.flatMap(group => group.ids),
    also: selected.flatMap(group => [group.text, ...(group.also ?? [])]).slice(1),
  }
  return [...groups.filter((_, i) => !indexes.includes(i)), combined]
    .sort((a, b) => b.ids.length - a.ids.length)
}

export function matchPoints(groups, id) {
  const match = groups.find(group => group.ids.includes(id))
  return match ? 250 * (match.ids.length - 1) : 0
}
