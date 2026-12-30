// Only built-in cards revealed to the entire table can be sent as hints.
export const promptGames = ['imposter', 'identity', 'flip']
export const recentHintLimit = 12
export const wordHistoryLength = { imposter: 12, identity: 72, flip: 120 }
