import type {Example} from './model'
import {alibiResult,validInterview} from '../../shared/alibi.mjs'

const facts=[
  {topic:'Arrival',question:'How did you get there?',original:'Blue taxi',options:['On foot','Red bus','Blue taxi','Gray truck']},
  {topic:'Snack',question:'What did you share?',original:'Popcorn',options:['Popcorn','Fries','Nachos','Cookies']},
  {topic:'Animal',question:'Which animal passed by?',original:'A poodle',options:['A duck','A rabbit','A kitten','A poodle']},
  {topic:'Witness',question:'Who waved at you?',original:'A pilot',options:['A cook','A pilot','A florist','A runner']},
  {topic:'Drink',question:'What did you drink?',original:'Cola',options:['Cola','Tea','Coffee','Water']},
  {topic:'Sound',question:'What did you hear?',original:'A bell',options:['A bell','A siren','A horn','A drumroll']},
]
function sheet(suspect:boolean){
  return {place:'the town fair',suspects:[suspect?'you':'finn','maya'],
    details:facts.map(({topic,question,original})=>({topic,question,remember:suspect?original:undefined}))}
}
export const alibi:Example={
  start:{prompt:'The parade trophy is missing.',stage:'memorize',alibi:sheet(true)},
  guide:room=>{
    if(room.phase==='reveal')return 'A detail holds up only if both suspects remember it correctly.'
    const suspect=room.alibi!.suspects.includes('you')
    return room.stage==='memorize'?suspect?'Study six facts. You’ll be asked about three.':'Pick one detail to test. Jo picks another and the game fills the last spot.':
      suspect?'Choose an answer for each question. Tap a step to edit it.':'Predict whether both suspects remember each detail. Maya often forgets the snack.'
  },
  alternative:room=>room.stage==='memorize'?'Try '+(room.alibi!.suspects.includes('you')?'detective':'suspect')+' instead':undefined,
  move:(room,m)=>{
    const {suspects,details}=room.alibi!
    const suspect=suspects.includes('you')
    if(m.type==='continue')return {patch:{alibi:sheet(!suspect)}}
    if(m.type!=='answer')return
    if(room.stage==='memorize'){
      const i=typeof m.value==='number'?m.value:0
      const questions=[facts[i],...facts.filter((_,index)=>index!==i)].slice(0,3)
      return {patch:{stage:'interview',alibi:{...room.alibi!,details:questions.map(({topic,question,options},index)=>({
        topic,question,options:suspect?options:undefined,selections:index<2?1:0,
      }))}}}
    }
    const value=String(m.value)
    if(!validInterview(value,suspect))return
    const asked=details!.map(d=>facts.find(f=>f.topic===d.topic)!)
    const statements={
      maya:asked.map(f=>f.topic==='Snack'?'Cookies':f.original),
      [suspects[0]]:asked.map((f,i)=>suspect?f.options[Number(value[i])]:f.original),
    }
    const predictions={jo:[1,0,1],[suspect?'finn':'you']:suspect?[1,1,1]:[...value].map(Number)}
    const {points,...result}=alibiResult(asked,suspects,statements,predictions)
    return {patch:{phase:'reveal',alibi:{...room.alibi!,details:undefined,...result},answer:value},gain:points.you??0}
  }
}
