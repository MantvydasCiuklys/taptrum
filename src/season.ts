import type {Game} from './protocol'

export const holidayTopic='Winter holidays'
// Every game with cards on that topic, best openers first.
export const holidayGames:Game[]=['quiz','imposter','draw','likely','mime','punchline','flip','photo','describe','echo','vault']

// December and the first week of January, when a host is likely to want it.
export function inHolidaySeason(today=new Date()){
  return today.getMonth()===11||(today.getMonth()===0&&today.getDate()<8)
}

// From 11:30 PM on December 31 until eight seconds into the new year.
export function midnightPhase(now:Date){
  const greeting=now.getMonth()===0&&now.getDate()===1&&!now.getHours()&&!now.getMinutes()&&now.getSeconds()<8
  if(greeting)return {left:0,year:now.getFullYear()}
  if(now.getMonth()!==11||now.getDate()!==31)return null
  const midnight=new Date(now.getFullYear()+1,0,1)
  const left=Math.ceil((midnight.getTime()-now.getTime())/1000)
  return left<=30*60?{left,year:midnight.getFullYear()}:null
}
