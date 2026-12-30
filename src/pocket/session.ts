import {acts,questions,styles,triples} from './decks'

// A hand lives in this tab only. Deck positions, seats, scores and clocks
// suffice to reconstruct it. Never write question text or the room URL.
const key='taptrum-pocket-hand'
export const threeTimes=[7000,12000,0]
export const sceneTimes=[45000,60000,0]
export const threeRounds=5

export type ThreeHand={
  game:'three'
  speed:number
  remaining:number
  cards:number[]
  results:('yes'|'pass'|'time')[]
}
export type SceneHand={
  game:'scene'
  speed:number
  remaining:number
  twist:number
  cards:{action:number;style:number}[]
  results:boolean[]
}
export type OddHand={
  game:'odd'
  card:number
  reverse:boolean
  players:number
  next:number
  first:number
  recent:number[]
  vote:number
  step:'pass'|'discuss'|'vote'
}
type Hand=ThreeHand|SceneHand|OddHand

const inRange=(value:number,min:number,max:number)=>Number.isInteger(value)&&value>=min&&value<=max
function validTime(speed:number,remaining:number,times:number[]){
  return inRange(speed,0,times.length-1)&&
    (times[speed]===0?remaining===0:Number.isFinite(remaining)&&remaining>0&&remaining<=times[speed])
}
function valid(hand:Hand){
  switch(hand?.game){
    case 'three':{
      const {cards,results,speed,remaining}=hand
      return validTime(speed,remaining,threeTimes)&&Array.isArray(cards)&&Array.isArray(results)&&
        cards.length>0&&cards.length<=threeRounds&&new Set(cards).size===cards.length&&
        cards.every(id=>inRange(id,0,triples.length-1))&&
        results.length<threeRounds&&inRange(cards.length-results.length,0,1)&&
        results.every(r=>r==='pass'||r==='yes'||r==='time')
    }
    case 'scene':{
      const {cards,results,speed,remaining,twist}=hand
      return validTime(speed,remaining,sceneTimes)&&inRange(twist,0,1)&&
        Array.isArray(cards)&&Array.isArray(results)&&cards.length<=acts.length&&results.length<cards.length&&
        cards.every(c=>inRange(c?.action,0,acts.length-1)&&
          (twist?inRange(c.style,0,styles.length-1):c.style===-1))&&
        new Set(cards.map(c=>c.action)).size===cards.length&&results.every(r=>typeof r==='boolean')
    }
    case 'odd':{
      const {players,card,reverse,next,first,recent,vote,step}=hand
      return inRange(players,3,12)&&inRange(card,0,questions.length-1)&&typeof reverse==='boolean'&&
        inRange(next,1,players)&&inRange(first,1,players)&&inRange(vote,0,players)&&
        Array.isArray(recent)&&inRange(recent.length,1,3)&&recent.every(p=>inRange(p,1,players))&&
        (step==='pass'||((step==='discuss'||step==='vote')&&next===players))
    }
    default:return false
  }
}

let playing=false
export function saveHand(hand:Hand){
  playing=true
  try{sessionStorage.setItem(key,JSON.stringify(hand))}catch{/* Game still works in memory. */}
}
export function loadHand():Hand|undefined{
  try{
    const hand=JSON.parse(sessionStorage.getItem(key)??'null')
    if(valid(hand))return hand
  }catch{/* Start from the games menu. */}
}
export function endHand(discard=true){
  // Looking at other games' rules after a reload doesn't replace a hand.
  if(!playing)return
  playing=false
  if(!discard)return
  try{sessionStorage.removeItem(key)}catch{/* Storage unavailable. */}
}
