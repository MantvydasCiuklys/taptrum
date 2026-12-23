import {games, gameIds} from './games'
import {gameInfo} from './gameInfo'
import {fits, needs, type Need, type Options} from './filters'
import {holidayGames} from './season'
import {customGames} from '../shared/custom.mjs'
import {knownNames, respell, similarTo} from '../shared/known-games.mjs'
import type { Game } from './protocol'

function normalize(text:string){
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}

// A number needs context. "2 truths 1 lie" and "50/50" are game names to players.
const numbers='one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen'.split(' ')
const amount='([1-9][0-9]{0,2}|'+numbers.join('|')+')'
const quantity=(word:string)=>Number(word)||numbers.indexOf(word)+1
const timeLimit=new RegExp('\\b(?:(?:in|for) )?(?:(?:under|within|up to|at most|less than|max) )?'+amount+' ?(?:m|mins?|minutes?)\\b(?: (?:max|or less))?','g')
const playerCount=new RegExp('\\b(?:for )?(?:(?:a )?(?:group|party|table) of )?'+amount+' ?(?:players?|people|persons?|ppl|friends|guests|participants)\\b','g')
const groupSize=new RegExp('\\b(?:(?:for )?(?:a )?(?:group|party|table) of|we are|there are|for) '+amount+'\\b(?! (?:teams?|truths?|lies?|phones?|edit|in a row))','g')
const preferences:Record<Need,RegExp>={
  taps:/\b(?:(?:no|without) (?:typing|writing|(?:a )?keyboard|text entry)|taps? only|typing free)\b/g,
  quiet:/\b(?:(?:no|without) (?:talking|speaking|sound|audio)|(?:play )?quiet(?:ly)?|silent(?= games?\b|\s*$))\b/g,
  neutral:/\b(?:(?:no|without) personal(?: questions?| stories| topics)?|nothing personal)\b/g,
  offstage:/\b(?:no|without) (?:performing|acting|performances?|public speaking)\b/g,
  visual:/\b(?:(?:mostly )?visual|little reading|less reading)\b/g,
  together:/\b(?:co ?op(?:erative)?|collaborative|work together)\b/g,
  apart:/\b(?:(?:play(?:ing)? )?(?:apart|online|remotely)|remote|(?:on|over) (?:a )?(?:video|voice) call|long distance|(?:no|without)(?: a)? shared screen)\b/g,
}

export function parseDiscovery(query:string):Options & {text:string}{
  let size=0, maxMinutes=0
  const selected:Need[]=[]
  function count(_:string,n:string){
    size=quantity(n)
    return ' '
  }
  // A number on its own can only be the size of the group.
  const typed=normalize(query).replace(/^(?:for )?(\d{1,2})$/,'$1 players').replace(/\b(\d{1,2}) of us\b/g,'$1 players')
    .replace(/\b(kids|family|adults|teens) (\d{1,2})$/,'$1 $2 players').replace(/^(?:short|very short|fast)$/,'under 5 minutes')
  let text=typed
    .replace(timeLimit,(_,n:string)=>{maxMinutes=quantity(n);return ' '})
    .replace(playerCount,count)
    .replace(groupSize,count)
    // Share the negation in "no talking or typing" but keep positive text such as "no typing and music".
    .replace(/\b(?:no|without) (typing|talking|speaking|acting|performing) (?:or|and) (?=typing|talking|speaking|acting|performing|personal questions|audio)/g,'no $1 no ')
  for(const {key} of needs){
    const rest=text.replace(preferences[key],(term,offset:number)=>
      term==='remote'&&text.slice(0,offset).endsWith('tv ')?term:' ')
    if(rest!==text)selected.push(key)
    text=rest
  }
  text=text.replace(/\b(?:party )?games?\b(?! show)/g,' ')
  if(size||maxMinutes||selected.length)text=text.replace(/\b(?:and|or|for|with|required|needed)\b/g,' ')
  return {text:normalize(text),size,maxMinutes,needs:selected}
}

// Index the strongest signals first. An exact title or category should beat
// an incidental mention of the same word in a game's instructions.
const index=gameIds.map(id=>{
  const game=games[id]
  const title=normalize(game.title)
  const aliases=[gameInfo[id].search,!game.seconds?'untimed':'',game.min===1?'solo':'',
    customGames.includes(id)?'custom packs own prompts':'',
    holidayGames.includes(id)?'christmas xmas new year holidays winter hanukkah festive':''].join(' ')
  const fields=[title,game.tags.join(' '),aliases,game.line+' '+gameInfo[id].line,game.rules].map(field=>normalize(field).split(' '))
  return {id,title,fields}
})

const skip=new Set(['the','is','a','an','game','games','with','for','and',
  // True of the whole library, so they can't narrow it down.
  'easy','simple','fun','good','best','party','popular','board','kids','children','family','teens','teenagers','adults'])
function relevance(fields:string[][],term:string){
  const variant=term.endsWith('s')?term.slice(0,-1):term+'s'
  const exact=fields.findIndex(words=>words.includes(term)||(term.length>2&&words.includes(variant)))
  if(exact>=0)return 10-exact*2
  if(fields[0].some(word=>word.startsWith(term)))return 5
  // Keep autocomplete on curated terms, not fragments of arbitrary rule text.
  return term.length>=3&&fields.slice(1,3).some(words=>words.some(word=>word.startsWith(term)))?1:0
}

const vocabulary=new Set(index.flatMap(({fields})=>fields.slice(0,3).flat()))

function literalMatches(text:string){
  const parts=text.split(' ').filter(word=>word&&!skip.has(word))
  if(!parts.length)return gameIds
  const results:{id:Game;score:number;passing:boolean}[]=[]
  for(const {id,title,fields} of index){
    const scores=parts.map(word=>relevance(fields,word))
    if(scores.includes(0))continue
    const bonus=title===text?100:title.startsWith(text)?15:0
    // A word that only turns up in the rules, such as a drawn vote, is a weak hit.
    results.push({id,score:scores.reduce((sum,value)=>sum+value,bonus),passing:scores.includes(2)})
  }
  const close=results.filter(item=>!item.passing)
  return (close.length?close:results).sort((a,b)=>b.score-a.score).map(item=>item.id)
}

function byName(text:string){
  const literal=literalMatches(text)
  const similar=similarTo(text)
  if(!similar)return literal
  const ids=similar.games as Game[]
  return similar.exact?[...new Set([...ids,...literal])]:literal.length?literal:ids
}

export function matchGames(keywords:string){
  const text=keywords
    .replace(/\b(?:(?:no|without)(?: a)? (?:timer|time limit|clock)|timer free)\b/g,'untimed')
    .replace(/\bsingle player\b/g,'solo')
  const found=byName(text)
  if(found.length)return found
  // Nothing fits as typed, so allow for a slip of the thumb.
  const name=respell(text,knownNames)
  if(name)return byName(name)
  const corrected=text.split(' ').map(word=>vocabulary.has(word)?word:respell(word,vocabulary)??word).join(' ')
  return corrected===text?found:byName(corrected)
}

/** Whether the words typed appear in a game, not only in a similar one's name. */
export const foundAsTyped=(text:string,id:Game)=>literalMatches(text).includes(id)

export function searchGames(query:string){
  const options=parseDiscovery(query)
  return options.size>12?[]:matchGames(options.text).filter(id=>fits(id,options))
}

export function suggestion(ids:Game[],last?:Game){
  const available=ids.length>1?ids.filter(id=>id!==last):ids
  return available[Math.floor(Math.random()*available.length)]
}
