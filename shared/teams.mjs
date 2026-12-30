import { games, isTeam } from './games.mjs'

// These games already split the room, share one score or have no scores.
const own = new Set(['bill', 'cross', 'relay', 'spotted'])
export const teamNames = ['Coral', 'Blue']
export const teamsFrom = 4

export function takesTeams(id) {
  return Object.hasOwn(games, id) && !isTeam(id) && !own.has(id)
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
