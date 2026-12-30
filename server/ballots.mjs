// The public tally keeps the existing answers shape for phones that joined
// before a deploy. Remove both the player IDs and the order of the voters.
// Sorting also makes every snapshot of the same result identical.
export function unlinkedVotes(values) {
  return Object.fromEntries([...values].sort().entries())
}

export function revealedAnswers({ game, players, settings }) {
  const votes = players.filter(p => p.answer !== undefined)
  if (game === 'likely' || game === 'imposter' || game === 'vault' || game === 'dub' ||
      (game === 'dilemma' && settings?.dilemma?.debate)) {
    return unlinkedVotes(votes.map(p => p.answer))
  }
  return Object.fromEntries(votes.map(p => [p.id, p.answer]))
}
