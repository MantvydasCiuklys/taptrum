import { gameIds, games } from './games'
import {restore} from './preferences'
import { minutes } from './filters'
import { partyScore } from './recommend'
import { customGames } from '../shared/custom.mjs'
import type { Game } from './protocol'

// Discovery is a tour through the catalog. A game can have multiple tags
// for filtering, but occupies just one spot on the page.
type Section = {title:string; ids:Game[]}
// Only the latest release belongs in the swipeable shelf. The rest of
// the library should be easy to browse by scrolling in one direction.
const latest:Game[]=['potato','alibi','brain','soundbooth','auction','story','receipt','flip']
const sections:Section[]=[
  {title:'Just added',ids:latest},
  {title:'Quick rounds',ids:['dilemma','interval','wake','recall','bank','lift']},
  {title:'Get to know each other',ids:['likely','mood','whosaid','spotlight','tales','readroom','rank','spotted']},
  {title:'Trivia & guessing',ids:['quiz','identity','atlas','vault','estimate','timeline','poll','buzzer','lens']},
  {title:'Bluff & deduce',ids:['imposter','parcel','train','museum','table','edit','market','bid']},
  {title:'Draw, act & improvise',ids:['draw','mime','callback','relay','photo','picture','plot','jobs']},
  {title:'Words & punchlines',ids:['sync','describe','punchline','link','dub','bill','circuit','cross']},
  {title:'Music',ids:['intro','setlist','mix']},
  {title:'Teamwork & strategy',ids:['signal','beacon','taxi','bags','sky','shop','shelf','mosaic','press']},
]

function recommended(eligible:Game[],size:number,played:Game[]){
  const scored=eligible.map(id=>({id,score:partyScore(id,size,played)}))
  return scored.sort((a,b)=>b.score-a.score).map(row=>row.id)
}

export function discover(eligible:Game[],played:Game[],current?:Game,size=0){
  const pool = new Set(eligible)
  // Prefer a new opener next time. Keep recently played games in their
  // usual groups as well as in the dedicated history view.
  const picks = recommended(eligible.filter(id=>id!==current),size,played).slice(0,4)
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
    case 'Recommended':return recommended(rows,size,played)
    default:return rows
  }
}
