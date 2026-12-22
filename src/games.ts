import { games } from '../shared/games.mjs'
import type { Game } from './protocol'
export { games }
export {countsDouble,isTeam,hasSpeedBonus,scoringFor,resultHeading} from '../shared/games.mjs'
export function rulesFor(game:Game,closeWords?:boolean){
  if(game==='imposter'&&closeWords)return 'One person gets a slightly different word. Nobody knows who. Give one short clue each without saying your word. Listen for a mismatch, then vote for another player. If you catch the odd one out, they get one guess at the group’s word.'
  return games[game].rules
}
// Photo ballots require a live room with memory-only storage.
export const gameIds = (Object.keys(games) as Game[]).filter(game=>game!=='photo'||import.meta.env?.VITE_TRANSPORT!=='cloud')
