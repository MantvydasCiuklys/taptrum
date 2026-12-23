import type {Game} from './protocol'

export const holidayTopic='Winter holidays'
// Every game with cards on that topic, best openers first.
export const holidayGames:Game[]=['quiz','imposter','draw','likely','mime','punchline','flip','photo','describe','echo','vault']

// December and the first week of January, when a host is likely to want it.
export function inHolidaySeason(today=new Date()){
  return today.getMonth()===11||(today.getMonth()===0&&today.getDate()<8)
}
