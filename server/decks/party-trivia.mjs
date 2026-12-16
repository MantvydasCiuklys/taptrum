import { partyScreen } from './party-screen.mjs'
import { partySounds } from './party-sounds.mjs'
import { partySports } from './party-sports.mjs'
import { partyTravel } from './party-travel.mjs'
import { partyNature } from './party-nature.mjs'
import { partyWords } from './party-words.mjs'

// Preserve this order. The first 50,000 cards keep their original history
// IDs and the new cards continue from there.
export const partyTrivia = [
  ...partyScreen, ...partySounds, ...partySports,
  ...partyTravel, ...partyNature, ...partyWords,
]
