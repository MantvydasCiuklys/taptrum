import {previousTriviaIds,restore,store} from './preferences'
import type {History} from './protocol'

// Version 1 covers the first 1,000 permanent card IDs. One bit per card
// keeps the QR readable. The last 15 IDs protect the first reshuffle too.
const bytes=125
const prefix='#quiz-history=1.'
type Cards={seen:number[];recent:number[]}

export function quizLink(){
  const quiz=restore<History>('decks',{}).quiz
  const seen=previousTriviaIds().filter(id=>id<8*bytes)
  if(!seen.length)return
  const recent=(Array.isArray(quiz)?quiz:quiz?.recent??[]).slice(-15).filter(id=>seen.includes(id))
  const bits=new Uint8Array(bytes+recent.length*2)
  for(const id of seen)bits[id>>3]|=1<<(id%8)
  const data=new DataView(bits.buffer)
  recent.forEach((id,i)=>data.setUint16(bytes+i*2,id))
  const payload=btoa(String.fromCharCode(...bits)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
  return {count:seen.length,path:'/'+prefix+seen.length+'.'+payload}
}

// A link can propose an import, but cannot write to storage on its own.
export function proposedQuiz():Cards|null|undefined{
  const {hash,search}=location
  if(!hash.startsWith('#quiz-history=')||new URLSearchParams(search).has('join'))return
  if(!hash.startsWith(prefix))return null
  const match=hash.slice(prefix.length).match(/^([1-9]\d{0,3})\.([a-zA-Z0-9_-]{167,207})$/)
  if(!match)return null
  try{
    const binary=atob(match[2].replaceAll('-','+').replaceAll('_','/'))
    if(binary.length<bytes||binary.length>bytes+30||(binary.length-bytes)%2)return null
    const seen:number[]=[],recent:number[]=[]
    for(let i=0;i<bytes*8;i++){
      if(binary.charCodeAt(i>>3)&(1<<(i%8)))seen.push(i)
    }
    if(seen.length!==Number(match[1]))return null
    for(let i=bytes;i<binary.length;i+=2){
      const id=binary.charCodeAt(i)*256+binary.charCodeAt(i+1)
      if(!seen.includes(id))return null
      recent.push(id)
    }
    return {seen,recent}
  }catch{return null}
}

export function addQuizCards(cards:Cards){
  const history=restore<History>('decks',{})
  const old=history.quiz
  const draws=Array.isArray(old)?[]:[...old?.draws??[]]
  if(Array.isArray(old))for(const id of old)draws[id]=(draws[id]||0)+1
  while(draws.length<bytes*8)draws.push(0)
  for(const id of cards.seen)draws[id]=Math.max(draws[id]||0,1)
  const prior=Array.isArray(old)?old:old?.recent??[]
  const recent=[...prior.filter(id=>!cards.recent.includes(id)),...cards.recent].slice(-15)
  store('decks',{...history,quiz:{draws,recent}})
  const stored=new Set(previousTriviaIds())
  return cards.seen.every(id=>stored.has(id))
}
