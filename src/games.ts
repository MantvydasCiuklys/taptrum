import { games } from '../shared/games.mjs'
import type { Game } from './protocol'
export { games }
export {isTeam,hasSpeedBonus,scoringFor,resultHeading} from '../shared/games.mjs'
// Photo ballots require a live room with memory-only storage.
export const gameIds = (Object.keys(games) as Game[]).filter(game=>game!=='photo'||import.meta.env?.VITE_TRANSPORT!=='cloud')
