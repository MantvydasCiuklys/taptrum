import type {Example} from './model'
import {storyEntry,storyResult} from '../../shared/story.mjs'

const order=['you','maya','finn','jo']
const targets={you:'penguin',maya:'quietly',finn:'tornado',jo:'shiny'}
const turns=[['wore','a','shiny'],['and','asked','for'],['quietly','before','sunrise.']]
const hand={author:'maya',choices:['and','quietly','wore']}
export const story:Example={
  start:{prompt:'Backstage, a',stage:'compose',story:{order,step:0,words:[],writer:'you',target:targets.you}},
  guide:room=>{
    const {step}=room.story!
    if(room.phase==='reveal')return 'Highlighted words were secrets. A writer can score for sneaking one in and for staying undetected.'
    if(room.stage==='vote')return 'Find Maya’s secret word. Try “quietly”.'
    return step===0?'Use “penguin” to start. Your three friends will add one word each.':
      step===4?'What did the penguin wear? Try “cape”.':'What did it ask for? Try “tickets”.'
  },
  move:(room,m)=>{
    if(m.type!=='answer')return
    const {words,step}=room.story!
    if(room.stage==='compose'){
      const word=storyEntry(m.value)
      if(!word)return
      const extra=[word,...turns[step/4]].map((text,i)=>({id:order[i],text}))
      const next={step:step+4,order,words:[...words,...extra]}
      if(next.step===12)return {patch:{story:{...next,hand},stage:'vote'}}
      return {patch:{story:{...room.story!,...next}}}
    }
    if(typeof m.value!=='number')return
    const hands={
      you:hand,maya:{author:'finn',choices:['a','asked','before']},
      finn:{author:'jo',choices:['for','shiny','sunrise']},
      jo:{author:'you',choices:[words[4].text.toLowerCase()]},
    }
    const {report,gains}=storyResult(words,targets,hands,{you:m.value,maya:3,finn:1,jo:0})
    return {patch:{phase:'reveal',story:{order,words,step,report},answer:m.value},gain:gains.you??0}
  }
}
