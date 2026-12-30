import {games} from './games'
import {fits,minutes,type Options} from './filters'
import {profiles,type Mood} from './gameProfiles'
import type {Game} from './protocol'

// Break ties with familiar, easy-to-explain openers. Object insertion
// order changes with each release and says nothing about who can play.
const starters:Game[]=['imposter','quiz','draw','likely','flip','identity','dilemma','mime','sync','atlas','recall','punchline','interval','timeline','circuit','press','mosaic']
export function partyScore(id:Game,size:number,played:Game[]){
  const {low,high}=profiles[id]
  const distance=size?Math.max(low-size,size-high,0):0
  const fit=distance?Math.max(0,8-2*distance):12
  const freshness=played.includes(id)?Math.min(played.indexOf(id)/3,4):6
  const starter=starters.includes(id)?4-starters.indexOf(id)/5:0
  return fit+freshness+starter
}

// Duration and player limits are hard constraints. Mood and sweet spot
// are preferences, so even one player can get suggestions for any mood.
type Selection={wanted?:Game[];kept?:Game[]}
export function recommendations(pool:Game[],filters:Options,mood:Mood,played:Game[],shown:Game[],{wanted=[],kept=[]}:Selection={}){
  const {size,maxMinutes}=filters
  const available=pool.filter(id=>fits(id,filters))
  const picks=kept.filter(id=>available.includes(id))
  const previous=shown.slice(-3)
  const ranked=available.filter(id=>!picks.includes(id)).map(id=>{
    const {mood:style}=profiles[id]
    const duration=minutes(id,size)
    const time=maxMinutes?4*duration/maxMinutes:0
    const affinity=style===mood?34:0
    const request=wanted.includes(id)?10:0
    // Finish the pool before repeating a suggestion. With only one or
    // two new games left, fill the gaps from an earlier set of picks.
    const repeat=previous.includes(id)?160:shown.includes(id)?80:0
    return {id,score:partyScore(id,size,played)+time+affinity+request-repeat}
  })
  const diversity=(id:Game)=>picks.some(p=>games[p].tags[0]===games[id].tags[0]||
    (mood==='Anything'&&profiles[p].mood===profiles[id].mood))?7:0
  while(picks.length<3&&ranked.length){
    ranked.sort((a,b)=>(b.score-diversity(b.id))-(a.score-diversity(a.id)))
    picks.push(ranked.shift()!.id)
  }
  return {picks,available}
}
