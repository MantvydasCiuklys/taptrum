import {decodeDraws,encodeDraws,packDeck} from '../shared/quiz-codec.mjs'
import { recentHintLimit,wordHistoryLength } from '../shared/replayHints.mjs'
import type { Game, History, Room, WordGame } from './protocol'

export function restore<T>(key:string, fallback:T):T {
  try {
    const data=localStorage.getItem('taptrum-'+key)
    return data ? JSON.parse(data) : fallback
  } catch {return fallback}
}

// The TV shortcut can open a lobby before a game is chosen. Keep its
// Family setting consistent with the library even with storage disabled.
let family=false
export const familyRooms=()=>restore('family',family)===true
export function rememberFamily(value:boolean){
  family=value
  store('family',value)
}

export function store<T>(key:string, data:T) {
  try {
    localStorage.setItem('taptrum-'+key, JSON.stringify(data))
    return true
  } catch {
    // Rooms still work when persistent storage is unavailable.
    return false
  }
}

let lastDeal=''
export function savePlayed(history?:History) {
  if(!history)return
  const serialized=JSON.stringify(history)
  if(serialized===lastDeal)return
  lastDeal=serialized
  const saved=restore<History>('decks',{})
  // Two tabs can host at the same time. Keep the cards dealt by both.
  for(const game of Object.keys(history) as Game[]){
    let updated=history[game]
    if(updated&&!Array.isArray(updated)&&updated.packed){
      const draws=decodeDraws(updated.packed)
      if(!draws)continue
      updated={draws,recent:updated.recent}
    }
    const current=saved[game]
    if(!updated)continue
    saved[game]=!Array.isArray(updated)&&current&&!Array.isArray(current)&&Array.isArray(current.draws)?
      {...updated,draws:updated.draws.map((count,index)=>Math.max(count,current.draws[index]||0))}:updated
  }
  store('decks',saved)
}

// Remember the built-in card a guest just saw. If they host next time on
// this browser, their own history already includes it. No guesses are saved.
export function rememberQuestion(room:Room){
  const id=room.quizCard
  if(room.phase!=='lobby'&&id!=null)rememberCard('quiz',id,room.gameInstance+'.'+room.round+(room.replacement?'.replacement':''))
}

export function rememberCard(game:'quiz'|'draw',id:number,key:string){
  rememberCards(game,[id],key)
}

// Save the whole reveal together. A single Who Am I? round can show
// twelve new cards, and a fast Flip It turn can show many more.
export function rememberCards(game:'quiz'|'draw'|WordGame,ids:number[],key:string){
  if(!ids.length||ids.some(id=>!Number.isSafeInteger(id)||id<0||id>=100000))return
  const logged=restore<string[]>('recent-questions',[])
  if(!Array.isArray(logged)||logged.includes(key)||restore('last-question','')===key)return
  const saved=restore<History>('decks',{})
  const old=saved[game]
  const recent=Array.isArray(old)?old:old?.recent??[]
  const draws=Array.isArray(old)?[]:old?.draws??[]
  if(!Array.isArray(recent)||!Array.isArray(draws))return
  if(Array.isArray(old))for(const n of old)draws[n]=(draws[n]||0)+1
  for(const id of ids)draws[id]=(draws[id]||0)+1
  const maximum=game==='quiz'?15:game==='draw'?12:wordHistoryLength[game]
  if(store('decks',{...saved,[game]:{draws,recent:[...recent,...ids].slice(-maximum)}})){
    store('recent-questions',[...logged,key].slice(-40))
  }
}

// Two sorted ID sets. Neither gives the order in which the words appeared.
export function previousDrawHints(){
  return previousWordHints('draw')
}

export function previousWordHints(game:WordGame|'draw'){
  const deck=restore<History>('decks',{})?.[game]
  const ids=(list:number[])=>[...new Set(list.filter(id=>Number.isSafeInteger(id)&&id>=0))].sort((a,b)=>a-b)
  const seen=Array.isArray(deck)?ids(deck):Array.isArray(deck?.draws)?
    deck.draws.flatMap((count,id)=>count>0?[id]:[]):[]
  const recent=Array.isArray(deck)?deck:deck?.recent
  return {seen,recent:Array.isArray(recent)?ids(recent.slice(-recentHintLimit)).filter(id=>seen.includes(id)):[]}
}

// Optional room hints contain stable card IDs only, without answers or counts.
export function previousTriviaIds(){
  const quiz=restore<History>('decks',{})?.quiz
  if(!quiz)return []
  if(Array.isArray(quiz))return [...new Set(quiz.filter(id=>Number.isSafeInteger(id)&&id>=0))].sort((a,b)=>a-b)
  if(!Array.isArray(quiz.draws))return []
  return quiz.draws.flatMap((count,id)=>count>0?[id]:[])
}

export function rememberGame(game:Game){
  const previous=restore<Game[]>('recents',[])
  if(Array.isArray(previous)&&previous[0]!==game){
    store('recents',[game,...previous.filter(id=>id!==game)])
  }
}

export function historyForRoom(){
  const history=restore<History>('decks',{})
  for(const key of Object.keys(history) as Game[]){
    const deck=history[key]
    if(deck)history[key]=packDeck(deck)
  }
  return history
}

export function guestHistory(ids:number[]){
  if(ids.length<1001)return ids
  const draws=Array(ids[ids.length-1]+1).fill(0)
  for(const id of ids)draws[id]=1
  return encodeDraws(draws)
}
