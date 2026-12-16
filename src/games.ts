import { games } from '../shared/games.mjs'
import type { Game } from './protocol'
export { games }
export {isTeam,hasSpeedBonus,scoringFor,resultHeading} from '../shared/games.mjs'
export const gameIds = Object.keys(games) as Game[]
