// Votes without a speed bonus. They stay open until everyone has voted or
// time runs out, so a slip of the thumb isn't final.
const openBallots = new Set(['likely', 'dilemma', 'imposter', 'punchline', 'whosaid'])

export const canRevote = (game, stage) => openBallots.has(game) && (!stage || stage === 'vote')
