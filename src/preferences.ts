import {decodeDraws,encodeDraws,packQuiz} from '../shared/quiz-codec.mjs'
import type { Game, History, Room } from './protocol'

export function restore<T>(key:string, fallback:T):T {
  try {
    const data=localStorage.getItem('taptrum-'+key)
    return data ? JSON.parse(data) : fallback
  } catch {return fallback}
}

export function store<T>(key:string, data:T) {
  try {localStorage.setItem('taptrum-'+key, JSON.stringify(data))} catch {
    // Rooms still work when persistent storage is unavailable.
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
  if(room.phase==='lobby'||id==null||!Number.isSafeInteger(id)||id<0||id>=100000)return
  const key=room.gameInstance+'.'+room.round
  const logged=restore<string[]>('recent-questions',[])
  if(logged.includes(key)||restore('last-question','')===key)return
  const saved=restore<History>('decks',{})
  const old=saved.quiz
  const recent=Array.isArray(old)?old:old?.recent??[]
  const draws=Array.isArray(old)?[]:old?.draws??[]
  if(Array.isArray(old))for(const n of old)draws[n]=(draws[n]||0)+1
  draws[id]=(draws[id]||0)+1
  store('decks',{...saved,quiz:{draws,recent:[...recent,id].slice(-15)}})
  store('recent-questions',[...logged,key].slice(-40))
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
  if(history.quiz)history.quiz=packQuiz(history.quiz)
  return history
}

export function guestHistory(ids:number[]){
  if(ids.length<1001)return ids
  const draws=Array(ids[ids.length-1]+1).fill(0)
  for(const id of ids)draws[id]=1
  return encodeDraws(draws)
}
