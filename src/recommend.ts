import {games} from './games'
import {fits,minutes,type Options} from './filters'
import {profiles,type Mood} from './gameProfiles'
import type {Game} from './protocol'

// Duration and player limits are hard constraints. Mood and sweet spot
// are preferences, so even one player can get suggestions for any mood.
export function recommendations(pool:Game[],filters:Options,mood:Mood,played:Game[],shown:Game[]){
  const {size,maxMinutes}=filters
  const available=pool.filter(id=>fits(id,filters))
  const ranked=available.map(id=>{
    const {low,high,mood:style}=profiles[id]
    const duration=minutes(id,size)
    const distance=size?Math.max(low-size,size-high,0):0
    const fit=distance?Math.max(0,8-2*distance):12
    const time=maxMinutes?4*duration/maxMinutes:0
    const freshness=played.includes(id)?Math.min(played.indexOf(id)/3,4):6
    const affinity=style===mood?34:0
    const repeat=shown.includes(id)?65:0
    return {id,score:fit+time+freshness+affinity-repeat}
  })
  const picks:Game[]=[]
  const diversity=(id:Game)=>picks.some(p=>games[p].tags[0]===games[id].tags[0])?7:0
  while(picks.length<3&&ranked.length){
    ranked.sort((a,b)=>(b.score-diversity(b.id))-(a.score-diversity(a.id)))
    picks.push(ranked.shift()!.id)
  }
  return {picks,available}
}
