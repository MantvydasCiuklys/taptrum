import {games,gameIds,isTeam} from './games'
import {roomAllows} from '../shared/family.mjs'
import type {Game,Room} from './protocol'
import {store} from './preferences'
import {holidayGames,holidayTopic,inHolidaySeason} from './season'
import {fits,gameLength,hiddenGames,meets,minutes,needs,type Options} from './filters'
import {normalizeSearch} from './discovery'
import {describePreset,familyCompatible,lineupPath,MAX,restorePlan,type Preset} from './lineupLink'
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
export const savedOrderEvent='taptrum-order-saved'
export const suggestedTitle=(ids:Game[])=>games[ids[0]].title+(ids.length>1?' + '+(ids.length-1):'')
export const orderKey=(item:Lineup)=>lineupPath({ids:item.games,family:!!item.family,preset:item.preset??{}})
export const sameList=(a:Lineup,b:Lineup)=>a.title===b.title&&orderKey(a)===orderKey(b)
// Automatic names like “Trivia Rush + 2” can refer to different orders.
// Show a subtitle only when there’s a real choice to disambiguate.
export function orderDetail(lists:Lineup[],item:Lineup){
  if(lists.some(other=>other!==item&&other.title===item.title&&other.games.join()!==item.games.join()))
    return item.games.map(id=>games[id].title).join(' · ')
}
function storedLists():Lineup[]|undefined{
  // A missing collection is safe to initialize. An unreadable one must
  // never be replaced by the next save from a different tab.
  try{
    const raw=localStorage.getItem('taptrum-lineups')
    if(raw===null)return []
    const saved=JSON.parse(raw)
    return Array.isArray(saved)?saved:undefined
  }catch{return}
}
function readList(item:Lineup):Lineup|undefined{
  if(typeof item?.title!=='string'||!item.title.trim())return
  const plan=restorePlan(item.games,item.family===undefined?false:item.family,item.preset)
  if(!plan)return
  return {title:item.title,games:plan.ids,...(plan.family?{family:true}:{}),
    ...(Object.keys(plan.preset).length?{preset:plan.preset}:{})}
}
export const unavailableLists=()=>storedLists()?.filter(item=>!readList(item)).length??0
export function loadLists(){
  return storedLists()?.flatMap(item=>readList(item)??[])??[]
}
export function saveLists(lists:Lineup[]){
  const clean=lists.map(readList)
  if(clean.some(item=>!item))return false
  // Retain unsupported lineups if a newer device or a temporary deployment
  // wrote them, even when saving and deleting unrelated orders.
  const stale=storedLists()?.filter(item=>!readList(item))
  if(!stale)return false
  if(!store('lineups',[...clean,...stale])||JSON.stringify(loadLists())!==JSON.stringify(clean))return false
  if(typeof window!=='undefined')window.dispatchEvent(new Event(savedOrderEvent))
  return true
}
// Apply a single intent to the latest copy. Another tab can save an
// incoming order or rename a list while this editor is still open.
export type ListChange={before?:Lineup;after?:Lineup;position?:number}
type Result={error:string}|{undo:ListChange}
export function changeList({before,after,position=0}:ListChange):Result{
  const lists=loadLists()
  const index=before?lists.findIndex(item=>sameList(item,before)):Math.min(position,lists.length)
  if(index<0)return {error:'This lineup changed in another tab. Reopen it to see the latest version.'}
  const next=after&&readList(after)
  if((after&&!next)||(!before&&!next))return {error:'Check the lineup name, games and first game settings.'}
  if(before)lists.splice(index,1)
  if(next){
    const path=orderKey(next)
    if((!before||orderKey(before)!==path)&&lists.some(item=>orderKey(item)===path))
      return {error:'You already saved these games in this order with the same settings.'}
    lists.splice(index,0,next)
  }
  if(!saveLists(lists))return {error:'Couldn’t save on this device. Check your browser storage.'}
  return {undo:{before:next,after:before,position:index}}
}
export function connected(room:Room){
  return room.players.filter(p=>p.connected&&!p.resting&&!p.left).length
}
function estimate(id:Game,n:number,preset?:Preset){
  if(preset&&(preset.rounds||preset.pace)){
    const time=gameLength(id,{rounds:preset.rounds??games[id].rounds,pace:preset.pace,players:n})
    if(time)return time
  }
  return minutes(id,n)
}
export function lengthOf(list:Game[],n:number,preset?:Preset){
  return list.reduce((sum,id,i)=>sum+estimate(id,n,i?undefined:preset),0)
}
export function visibleOrders(lists:Lineup[],family:boolean,hidden:Game[],filters:Options,keywords=''){
  const rules={...filters,maxMinutes:0}
  const words=keywords.split(' ').filter(Boolean)
  return lists.filter(item=>{
    if(family&&!familyCompatible({ids:item.games,preset:item.preset??{},family}))return false
    if(!item.games.every((id,i)=>!hidden.includes(id)&&fits(id,rules)&&
      (!filters.maxMinutes||estimate(id,filters.size,i?undefined:item.preset)<=filters.maxMinutes)))return false
    if(!words.length)return true
    const fields=[item.title,...item.games.map(id=>games[id].title),describePreset(item.preset??{})]
    const text=normalizeSearch(fields.join(' '))
    return words.every(word=>text.includes(word))
  })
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
