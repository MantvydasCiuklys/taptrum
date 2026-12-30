import {isFamilyGame,isFamilyTopic} from '../shared/family.mjs'
import {paceOptions} from '../shared/timing.mjs'
import {categoryGames,gameIds,games} from './games'
import {presetLabel,publicTopics,type LaunchOptions} from './discovery'
import type {Difficulty,Game,Room} from './protocol'

// A new room holds a first game plus six games in the queue.
export const MAX=6
export type Preset=Pick<LaunchOptions,'difficulty'|'topics'|'randomCategory'|'rounds'|'pace'>
export type SharedLineup={ids:Game[];family:boolean;preset:Preset}
const levels:Difficulty[]=['easy','medium','hard','mixed','adaptive']
const keys=['lineup','family','rounds','pace','level','topic','random']
const isGame=(value:string):value is Game=>gameIds.some(id=>id===value)
const isLevel=(value:string):value is Difficulty=>levels.some(level=>level===value)
const trivia=(id:Game)=>id==='quiz'||id==='vault'
const allowedRounds=(id:Game,n:number)=>(games[id].lengths as number[]).includes(n)
const allowedPace=(id:Game,n:number)=>!!games[id].seconds&&paceOptions.some(option=>option.value===n)
const validTopics=(game:Game,names:string[])=>{
  const allowed=publicTopics(game)
  return names.length<=allowed.length&&(game!=='spotted'||names.length<=1)&&
    names.every(name=>allowed.includes(name))&&new Set(names).size===names.length
}

// Only a small allowlist from the current game can leave this device.
// Never serialize the room, a saved list title, or the current URL.
export function currentPreset(room:Room){
  const preset:Preset={}
  const {game}=room
  if(room.unpicked||room.custom||room.playlist)return preset
  if(room.total!==games[game].rounds&&allowedRounds(game,room.total))preset.rounds=room.total
  if(room.pace!==1&&allowedPace(game,room.pace))preset.pace=room.pace
  if(trivia(game)&&room.difficulty&&room.difficulty!=='mixed'&&isLevel(room.difficulty))preset.difficulty=room.difficulty
  if(!room.randomCategory&&room.topics.length&&validTopics(game,room.topics))preset.topics=room.topics
  if(room.randomCategory&&categoryGames.includes(game))preset.randomCategory=true
  return preset
}

export function describePreset(preset:Preset){
  return [
    presetLabel(preset,true),
    preset.rounds&&preset.rounds+(preset.rounds===1?' round':' rounds'),
    paceOptions.find(option=>option.value===preset.pace)?.label,
  ].filter(Boolean).join(' · ')
}

export function familyCompatible({ids,preset}:SharedLineup){
  return ids.every(isFamilyGame)&&(!preset.topics||preset.topics.every(name=>isFamilyTopic(ids[0],name)))
}

export function lineupPath({ids,family,preset}:SharedLineup){
  // The fragment stays on the client. A link contains a new room plan,
  // never an invitation or a host credential.
  if(!ids.length||ids.length>MAX+1||!ids.every(isGame))return
  const params=new URLSearchParams()
  params.set('lineup',ids.join('.'))
  if(family)params.set('family','1')
  if(preset.rounds)params.set('rounds',String(preset.rounds))
  if(preset.pace)params.set('pace',String(preset.pace))
  if(preset.difficulty)params.set('level',preset.difficulty)
  if(preset.randomCategory)params.set('random','1')
  for(const name of preset.topics??[])params.append('topic',name)
  const hash='#'+params.toString()
  return parseLineup(hash)?'/'+hash:undefined
}

// Restore only public setup choices. A saved copy from another build may
// have a stale topic or game. Never silently start it with different rules.
export function restorePlan(ids:Game[],family:boolean,preset:Preset={}):SharedLineup|undefined{
  if(!Array.isArray(ids)||typeof family!=='boolean'||!preset||typeof preset!=='object'||Array.isArray(preset))return
  if(Object.keys(preset).some(key=>!['topics','randomCategory','difficulty','rounds','pace'].includes(key)))return
  if(preset.topics!==undefined&&(!Array.isArray(preset.topics)||!preset.topics.every(t=>typeof t==='string')))return
  if(preset.randomCategory!==undefined&&typeof preset.randomCategory!=='boolean')return
  if(preset.difficulty!==undefined&&!isLevel(preset.difficulty))return
  if(preset.rounds!==undefined&&(!Number.isInteger(preset.rounds)||preset.rounds<1))return
  if(preset.pace!==undefined&&(!Number.isFinite(preset.pace)||preset.pace<=0))return
  const path=lineupPath({ids,family,preset})
  return path&&parseLineup(path.slice(1))||undefined
}

export function parseLineup(hash:string):SharedLineup|null|undefined{
  if(!hash.startsWith('#lineup='))return
  if(hash.length>2400)return null
  const params=new URLSearchParams(hash.slice(1))
  for(const key of params.keys()){
    if(!keys.includes(key)||(key!=='topic'&&params.getAll(key).length>1))return null
  }
  const ids=(params.get('lineup')??'').split('.')
  if(ids.length>MAX+1||!ids.every(isGame))return null
  const game=ids[0]
  if(params.has('family')&&params.get('family')!=='1')return null
  const family=params.has('family')
  const preset:Preset={}
  if(params.has('level')){
    const level=params.get('level')!
    if(!trivia(game)||!isLevel(level))return null
    preset.difficulty=level
  }
  if(params.has('rounds')){
    const value=Number(params.get('rounds'))
    if(String(value)!==params.get('rounds')||!allowedRounds(game,value))return null
    preset.rounds=value
  }
  if(params.has('pace')){
    const value=Number(params.get('pace'))
    if(String(value)!==params.get('pace')||!allowedPace(game,value))return null
    preset.pace=value
  }
  const topics=params.getAll('topic')
  if(!validTopics(game,topics))return null
  if(topics.length)preset.topics=topics
  if(params.has('random')){
    if(params.get('random')!=='1'||topics.length||!categoryGames.includes(game))return null
    preset.randomCategory=true
  }
  const result={ids,family,preset}
  return !family||familyCompatible(result)?result:null
}
