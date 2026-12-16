import {quizCapacity,encodeDraws,decodeDraws} from '../shared/quiz-codec.mjs'
import {previousTriviaIds,restore,store} from './preferences'
import type {History} from './protocol'

// Version 1 covers the first 1,000 permanent card IDs. One bit per card
// keeps the QR readable. The last 15 IDs protect the first reshuffle too.
const bytes=125
const prefix='#quiz-history=1.'
type Cards={seen:number[];recent:number[]}

// Send just the set of seen IDs. Use whichever is shorter for a given
// night, sparse runs or one bit per card. No server upload is needed.
export function quizLink(){
  const quiz=restore<History>('decks',{}).quiz
  const seen=previousTriviaIds().filter(id=>id<quizCapacity)
  if(!seen.length)return
  const past=new Set(seen)
  const recent=(Array.isArray(quiz)?quiz:quiz?.recent??[]).slice(-15).filter(id=>past.has(id))
  const length=seen[seen.length-1]+1
  const bits=new Uint8Array(Math.ceil(length/8))
  const draws=Array(length).fill(0)
  for(const id of seen){
    bits[id>>3]|=1<<(id%8)
    draws[id]=1
  }
  const dense=btoa(String.fromCharCode(...bits)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
  const runs=encodeDraws(draws)
  const data=runs.length<dense.length?'r'+runs:'b'+dense
  const path='/#quiz-history=2.'+seen.length+'.'+data+'.'+recent.map(id=>id.toString(36)).join('-')
  return {count:seen.length,path}
}

function readV2(hash:string):Cards|null{
  const match=hash.match(/^#quiz-history=2\.([1-9]\d{0,4})\.([rb])([a-zA-Z0-9_-]{1,10923})\.([0-9a-z-]{0,74})$/)
  if(!match)return null
  const seen:number[]=[]
  if(match[2]==='r'){
    const draws=decodeDraws(match[3])
    if(!draws)return null
    draws.forEach((v,id)=>{if(v)seen.push(id)})
  }else{
    const bits=atob(match[3].replaceAll('-','+').replaceAll('_','/'))
    for(let i=0;i<bits.length*8;i++)if(bits.charCodeAt(i>>3)&(1<<(i%8)))seen.push(i)
  }
  const recent=match[4]?match[4].split('-').map(t=>parseInt(t,36)):[]
  if(seen.length!==Number(match[1])||recent.length>15||recent.some(id=>!seen.includes(id)))return null
  return {seen,recent}
}

// A link can propose an import, but cannot write to storage on its own.
export function proposedQuiz():Cards|null|undefined{
  const {hash,search}=location
  if(!hash.startsWith('#quiz-history=')||new URLSearchParams(search).has('join'))return
  if(hash.startsWith('#quiz-history=2.')){
    try{return readV2(hash)}catch{return null}
  }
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
  while(draws.length<=cards.seen[cards.seen.length-1])draws.push(0)
  for(const id of cards.seen)draws[id]=Math.max(draws[id]||0,1)
  const prior=Array.isArray(old)?old:old?.recent??[]
  const recent=[...prior.filter(id=>!cards.recent.includes(id)),...cards.recent].slice(-15)
  store('decks',{...history,quiz:{draws,recent}})
  const stored=new Set(previousTriviaIds())
  return cards.seen.every(id=>stored.has(id))
}
