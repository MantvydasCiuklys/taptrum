import { games, isTeam } from './games.mjs'

// These games already split the room, share one score or have no scores.
const own = new Set(['bill', 'cross', 'relay', 'spotted'])
export const teamNames = ['Coral', 'Blue']
export const teamsFrom = 4

export function takesTeams(id) {
  return Object.hasOwn(games, id) && !isTeam(id) && !own.has(id)
}

/**
 * The lobby previews the same sides that play if the game starts now.
 * Keep seats in join order and borrow only the last players needed to
 * balance the relay. The lobby assignments survive for the next game.
 * @template {{id:string,team?:number}} P
 * @param {P[]} players Active players in roster order, before shuffling turns.
 */
export function relayPlan(players) {
  if (players.length < teamsFrom || players.some(p => p.team !== 0 && p.team !== 1)) return
  const sides = [0, 1].map(team => players.filter(p => p.team === team))
  const larger = sides[0].length > sides[1].length ? 0 : 1
  const target = 1 - larger
  const moved = sides[larger].splice(Math.ceil(players.length / 2))
  sides[target].push(...moved)
  return { sides, target, moved }
}

/**
 * The average keeps five against four fair, and somebody who leaves takes
 * their points with them.
 * @template {{ team?: number, score: number }} P
 * @param {P[]} players
 */
export function teamScores(players) {
  const sides = [0, 1].map(team => {
    const members = players.filter(p => p.team === team)
    const total = members.reduce((sum, p) => sum + p.score, 0)
    return { team, members, average: members.length ? total / members.length : 0 }
  })
  return sides.every(side => side.members.length) ? sides : []
}

/**
 * Teams with the best average, or none if nobody has a point.
 * @param {{ team?: number, score: number }[]} players
 */
export function leadingTeams(players) {
  const sides = teamScores(players)
  const high = Math.max(0, ...sides.map(side => side.average))
  return high > 0 ? sides.filter(side => side.average === high).map(side => side.team) : []
}
