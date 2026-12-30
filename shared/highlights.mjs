// Only page identifiers cross the wire. Each device renders public scores
// and awards from its own room view. Never include a prompt, line or upload.
export function highlightPages(night, playerCount) {
  if (!night?.played) return []
  const ids = ['night']
  for (const award of night.awards ?? []) {
    if (award.kind !== 'wins') ids.push(award.kind)
  }
  if (night.tournament?.games) ids.push('tournament')
  if (playerCount > 0 && Object.keys(night.wins).length) {
    const pages = Math.ceil(playerCount / 6)
    for (let i = pages - 1; i >= 0; i--) ids.push('places-' + i)
  }
  return ids
}
