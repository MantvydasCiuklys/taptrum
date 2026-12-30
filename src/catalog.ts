import { gameIds, games } from './games'
import {restore} from './preferences'
import { minutes } from './filters'
import { customGames } from '../shared/custom.mjs'
import type { Game } from './protocol'

// Discovery is a tour through the catalog. A game can have multiple tags
// for filtering, but occupies just one spot on the page.
type Section = {title:string; ids:Game[]}
const latest:Game[]=['soundbooth','alibi','auction','story','brain','receipt','potato','flip','callback','picture','wake','beacon','link','bid','bags','parcel','bank','lift','mood','taxi','poll','photo','dub','intro']
const sections:Section[]=[
  {title:'Just added',ids:latest},
  {title:'Quick rounds',ids:['dilemma','sync','interval','recall','estimate','mix']},
  {title:'Get to know each other',ids:['likely','whosaid','spotlight','tales','readroom','rank']},
  {title:'Bluff & deduce',ids:['imposter','train','museum','table','edit','market']},
  {title:'Trivia & guessing',ids:['quiz','identity','atlas','vault','timeline','buzzer','lens']},
  {title:'Draw, act & improvise',ids:['draw','mime','relay','punchline','plot','jobs','setlist','bill']},
  {title:'Word games',ids:['describe','circuit','cross']},
  {title:'Teamwork & strategy',ids:['signal','sky','shop','shelf','mosaic','press','spotted']},
]
const starters:Game[]=['imposter','quiz','draw','likely','identity','dilemma','mime','sync','atlas','punchline','recall','mosaic']

export function discover(eligible:Game[],played:Game[],current?:Game){
  const pool = new Set(eligible)
  const ranked = [...new Set([...starters,...eligible])].filter(id=>pool.has(id)&&id!==current)
  // Prefer a new opener next time. Keep recently played games in their
  // usual groups as well as in the dedicated history view.
  const picks = ranked.sort((a,b)=>Number(played.includes(a))-Number(played.includes(b))).slice(0,4)
  for(const id of picks)pool.delete(id)
  const groups:Section[]=[]
  if(picks.length)groups.push({title:'Party starters',ids:picks})
  for(const {title,ids} of sections){
    const games=ids.filter(id=>pool.delete(id))
    if(games.length)groups.push({title,ids:games})
  }
  if(pool.size)groups.push({title:'More games',ids:[...pool]})
  return groups
}

export function personalList(key:'saved'|'recents'){
  const list=restore<Game[]>(key,[])
  return Array.isArray(list)?Array.from(new Set(list.filter(id=>gameIds.includes(id)))):[]
}

export function inCollection(name:string,id:Game,saved:Game[],played:Game[],hidden:Game[]){
  if(name==='Hidden')return hidden.includes(id)
  if(hidden.includes(id))return false
  switch(name){
    case 'Discover':case 'All games':return true
    case 'Saved':return saved.includes(id)
    case 'New games':return latest.includes(id)
    case 'Recently played':return played.includes(id)
    case 'Unplayed':return !played.includes(id)
    case 'Custom packs':return customGames.includes(id)
    default:return games[id].tags.includes(name)
  }
}

export function defaultOrder(tag:string,query:string){
  if(query)return 'Best match'
  if(tag==='All games')return 'A–Z'
  if(tag==='New games')return 'Newest first'
  if(tag==='Recently played')return 'Recently played'
  if(tag==='Saved')return 'Recently saved'
  return 'Recommended'
}
export function ordered(ids:Game[],order:string,size:number,saved:Game[],played:Game[]){
  const byTitle=(a:Game,b:Game)=>games[a].title.localeCompare(games[b].title,'en')
  const rows=ids.slice()
  switch(order){
    case 'A–Z':return rows.sort(byTitle)
    case 'Shortest first':return rows.sort((a,b)=>minutes(a,size)-minutes(b,size)||byTitle(a,b))
    case 'Fewest players':return rows.sort((a,b)=>games[a].min-games[b].min||byTitle(a,b))
    case 'Newest first':return rows.sort((a,b)=>latest.indexOf(a)-latest.indexOf(b))
    case 'Recently saved':return rows.sort((a,b)=>saved.indexOf(b)-saved.indexOf(a))
    case 'Recently played':return rows.sort((a,b)=>played.indexOf(a)-played.indexOf(b))
    default:return rows
  }
}
