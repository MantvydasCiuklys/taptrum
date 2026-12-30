import {games,gameIds,isTeam} from './games'
import {roomAllows} from '../shared/family.mjs'
import type {Game,Room} from './protocol'
import {restore,store} from './preferences'
import {holidayGames,holidayTopic,inHolidaySeason} from './season'
import {hiddenGames,meets,minutes,needs} from './filters'
import {MAX,restorePlan,type Preset} from './lineupLink'
export {minutes} from './filters'
export {MAX} from './lineupLink'

export const budgets=[10,20,30,45]
export type MixStyle={name:string;hint:string;allows:(game:Game)=>boolean;topics?:string[]}
export const styles:MixStyle[]=[
  {name:'Any style',hint:'We’ll mix up the types of games.',allows:()=>true},
  {name:'First time together',hint:'No typing, performing or personal questions.',
    allows:id=>meets(id,'neutral')&&meets(id,'offstage')&&meets(id,'taps')},
  ...(inHolidaySeason()?[{name:holidayTopic,hint:'Every game deals Christmas and New Year cards.',topics:[holidayTopic],
    allows:(id:Game)=>holidayGames.includes(id)}]:[]),
  ...needs.map(rule=>({name:rule.name,hint:rule.hint+'.',allows:(id:Game)=>meets(id,rule.key)})),
  ...['Trivia','Bluffing','Creative','Words','Guessing'].map(tag=>({
    name:tag,hint:'Only games in '+tag+'.',allows:(id:Game)=>games[id].tags.includes(tag)
  }))
]
export type Lineup={title:string;games:Game[];family?:boolean;preset?:Preset}
function storedLists(){
  const saved=restore<Lineup[]>('lineups',[])
  return Array.isArray(saved)?saved:[]
}
function readList(item:Lineup):Lineup|undefined{
  if(typeof item?.title!=='string'||!item.title.trim())return
  const plan=restorePlan(item.games,item.family===undefined?false:item.family,item.preset)
  if(!plan)return
  return {title:item.title,games:plan.ids,...(plan.family?{family:true}:{}),
    ...(Object.keys(plan.preset).length?{preset:plan.preset}:{})}
}
export const unavailableLists=()=>storedLists().filter(item=>!readList(item)).length
export function loadLists(){
  return storedLists().flatMap(item=>readList(item)??[])
}
export function saveLists(lists:Lineup[]){
  const clean=lists.map(readList)
  if(clean.some(item=>!item))return false
  // Retain unsupported lineups if a newer device or a temporary deployment
  // wrote them, even when saving and deleting unrelated orders.
  const stale=storedLists().filter(item=>!readList(item))
  store('lineups',[...clean,...stale])
  return JSON.stringify(loadLists())===JSON.stringify(clean)
}
export function connected(room:Room){
  return room.players.filter(p=>p.connected&&!p.resting&&!p.left).length
}
export function lengthOf(list:Game[],n:number){
  return list.reduce((sum,id)=>sum+minutes(id,n),0)
}
export function durationText(n:number,prefix=''){
  return Number.isFinite(n)?prefix+n+' min':'Untimed'
}
export function alternatives(room:Room,playing:Game[],hidden=hiddenGames()){
  const count=connected(room)
  const exclude=new Set([room.unpicked?undefined:room.game,...room.queue,...playing,...hidden,...(room.excluded??[])])
  return gameIds.filter(id=>roomAllows(room,id)&&!exclude.has(id)&&(!count||games[id].min<=count))
}

// Make a short varied set. Suggestions get first choice, contemporary repeats
// get a penalty, and the first pick favors an easy warm-up. All timings
// are estimates with standard timers and room for a short reveal.
export function mixQueue(room:Room,budget:number,omit:Game[]=[],style:MixStyle=styles[0]){
  const count=connected(room)
  const target=MAX-room.queue.length
  const recent=new Set(room.night.games.slice(0,6).map(entry=>entry.game))
  const mix:Game[]=[]
  const hidden=hiddenGames()
  let left=budget
  while(mix.length<target){
    const previous=mix.at(-1)??room.queue.at(-1)??room.game
    const tags=new Set(mix.map(id=>games[id].tags[0]))
    const next=alternatives(room,mix,hidden)
      .filter(id=>style.allows(id)&&minutes(id,count)<=left)
      .map(id=>{
        const tag=games[id].tags[0]
        const votes=room.suggestions.find(s=>s.game===id)?.votes??0
        const easy=games[id].tags.includes('Quick play')
        const last=left<=10||mix.length===target-1
        const bonus=(!mix.length&&easy?2:0)+(isTeam(id)&&mix.length>0&&!mix.some(isTeam)?2:0)
        const penalty=(recent.has(id)?7:0)+(tag===games[previous].tags[0]?5:0)+(tags.has(tag)?1.5:0)
        const fitting=last?minutes(id,count)/left*2:0
        const priority=votes*9+bonus+fitting-penalty+Math.random()*4-(omit.includes(id)?9:0)
        return {id,priority}
      })
      .sort((a,b)=>b.priority-a.priority)[0]
    if(!next)break
    mix.push(next.id)
    left-=minutes(next.id,count)
  }
  return mix
}
