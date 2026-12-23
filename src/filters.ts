import {games,isTeam,gameIds} from './games'
import {gameInfo} from './gameInfo'
import {factsEach,secondsFor,usualTurns} from '../shared/timing.mjs'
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

export function meets(id:Game,need:Need) {
  const {traits}=gameInfo[id]
  switch(need){
    case 'taps':return !traits.includes('typing')
    case 'quiet':return !traits.includes('talking')&&!traits.includes('audio')
    case 'offstage':return !traits.includes('spotlight')
    case 'neutral':return !traits.includes('personal')
    case 'visual':return traits.includes('visual')
    case 'together':return id!=='rank'&&isTeam(id)
    case 'apart':return !traits.includes('inPerson')
  }
}

// What taking part asks of people, for the game's details.
export function asks(id:Game){
  const {traits}=gameInfo[id]
  const list:Ask[]=[]
  if(meets(id,'together'))list.push('Play as a team')
  if(traits.includes('spotlight'))list.push('Solo turns')
  if(traits.includes('talking'))list.push('Talk out loud')
  if(traits.includes('audio'))list.push('Sound on')
  if(id==='draw'||id==='relay'||id==='frame')list.push('Drawing')
  if(id==='photo')list.push('Use your camera')
  if(traits.includes('typing'))list.push('Some typing')
  if(traits.includes('personal')&&id!=='photo')list.push('About you')
  if(meets(id,'quiet')&&meets(id,'taps')&&!traits.includes('personal'))list.push('Just tap')
  return list
}
export type Ask='Play as a team'|'Solo turns'|'Talk out loud'|'Sound on'|'Some typing'|'About you'|'Just tap'|'Drawing'|'Use your camera'

export function apartAdvice(id:Game){
  if(!meets(id,'apart'))return
  if(id==='jobs')return 'Use a voice call. Name the prop out loud before you pitch.'
  if(id==='press')return 'Play solo on each phone. No call needed.'
  if(id==='dub')return 'Read the captions on your phone. No call needed.'
  return gameInfo[id].traits.includes('talking')?'Join a voice call with your group. Keep your screen private.':
    'Everyone plays on their own screen. No call needed.'
}

export function minutes(id:Game,n:number){
  if(!games[id].seconds)return Infinity
  if(!games[id].lengths.length&&n>0){
    if(id==='echo')return Math.ceil(Math.max(n,games.echo.min)/(n>=8?2:1)*75/60)
    const count=Math.max(n,games[id].min)
    const extra=id==='whosaid'?(count<=4?95:65):id==='frame'?150:0
    const turn=id==='plot'||id==='frame'?30:id==='whosaid'?33:secondsFor(id,1,undefined,0,n)+(id==='jobs'||id==='tales'?25:id==='edit'?35:0)+10
    const laps=id==='whosaid'?factsEach(count):id==='frame'?1:usualTurns(count)
    return Math.max(2,Math.ceil((extra+count*laps*turn)/60))
  }
  return parseInt(games[id].duration,10)
}
// About how long a game takes with the host's own settings. Undefined when it depends on the room.
export function gameLength(id:Game,{rounds,turns,pace=1,players}:{rounds:number;turns?:number;pace?:number;players:number}){
  const game=games[id]
  if(!game.seconds||id==='cross')return
  const count=Math.max(players,game.min)
  const slower=secondsFor(id,pace,undefined,0,count)-secondsFor(id,1,undefined,0,count)
  const [seconds,played]=game.lengths.length?[parseInt(game.duration,10)*60*rounds/game.rounds,rounds]:
    [minutes(id,count)*60*(turns?turns/usualTurns(count):1),count*(turns??1)]
  return Math.max(1,Math.round((seconds+played*slower)/60))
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
