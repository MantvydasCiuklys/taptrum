import {games,isTeam,gameIds} from './games'
import {restore} from './preferences'
import type {Game} from './protocol'

export const needs=[
  {key:'taps',name:'No typing',hint:'No keyboard after joining'},
  {key:'quiet',name:'Play quietly',hint:'No talking or audio required'},
  {key:'neutral',name:'No personal questions',hint:'No preferences or stories about you'},
  {key:'offstage',name:'No performing',hint:'No acting or solo presentations'},
  {key:'visual',name:'Mostly visual',hint:'Little reading after the rules'},
  {key:'together',name:'Cooperative',hint:'Work toward one shared result'},
  {key:'apart',name:'Play apart',hint:'No shared screen needed. Use your own call for talking games'},
] as const
export type Need=typeof needs[number]['key']
export type Options={size:number;maxMinutes:number;needs:Need[]}
export const blank:Options={size:0,maxMinutes:0,needs:[]}

// Classify the standard game. A custom deck can change the reading level
// or subject matter. A game's title and category alone aren't sufficient.
const typing=new Set<Game>(['story','brain','receipt','link','dub','draw','identity','estimate','punchline','whosaid','sync','relay','museum','bill'])
const talking=new Set<Game>(['flip','picture','callback','bags','parcel','taxi','cross','rank','imposter','mime','describe','signal','market','edit','jobs','train','table','setlist','plot','buzzer','tales'])
const personal=new Set<Game>(['photo','likely','dilemma','readroom','whosaid','spotlight','mood','tales'])
const visual=new Set<Game>(['picture','wake','beacon','bags','bank','lift','photo','signal','recall','interval','press','mosaic','plot','shelf','lens','sky','shop'])
const spotlight=new Set<Game>(['soundbooth','flip','picture','callback','cross','imposter','mime','describe','edit','jobs','setlist','plot','buzzer','tales'])
export function meets(id:Game,need:Need) {
  switch(need){
    case 'taps':return !typing.has(id)
    case 'quiet':return !talking.has(id)&&!['mix','intro','dub','soundbooth'].includes(id)&&id!=='spotted'
    case 'offstage':return !spotlight.has(id)
    case 'neutral':return !personal.has(id)
    case 'visual':return visual.has(id)
    case 'together':return id!=='rank'&&isTeam(id)
    case 'apart':return !['flip','callback','mime','spotted','mix','intro'].includes(id)
  }
}

export function apartAdvice(id:Game){
  if(!meets(id,'apart'))return
  if(id==='jobs')return 'Use a voice call. Name the prop out loud before you pitch.'
  if(id==='press')return 'Play solo on each phone. No call needed.'
  if(id==='dub')return 'Read the captions on your phone. No call needed.'
  return talking.has(id)?'Join a voice call with your group. Keep your screen private.':
    'Everyone plays on their own screen. No call needed.'
}

export function minutes(id:Game,n:number){
  if(id==='story'&&n>0)return Math.ceil((Math.max(3,n)*3*games.story.seconds+35)/60)
  if(!games[id].seconds)return Infinity
  if(!games[id].lengths.length&&n>0){
    const extra=id==='whosaid'?65:0
    const turn=id==='plot'?30:id==='whosaid'?33:games[id].seconds+(id==='jobs'||id==='tales'||id==='brain'?25:id==='edit'?35:0)+10
    return Math.max(2,Math.ceil((extra+Math.max(n,games[id].min)*turn)/60))
  }
  return parseInt(games[id].duration,10)
}
export function fits(id:Game,options:Options) {
  const {size,maxMinutes,needs}=options
  if(size&&games[id].min>size)return false
  if(maxMinutes&&minutes(id,size)>maxMinutes)return false
  return needs.every(need=>meets(id,need))
}
export function hiddenGames(){
  const stored=restore<Game[]>('hidden',[])
  return Array.isArray(stored)?gameIds.filter(id=>stored.includes(id)):[]
}
