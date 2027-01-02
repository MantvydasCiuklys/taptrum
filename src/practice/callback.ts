import type {Example} from './model'

const scene={animal:'penguin',item:'suitcase',action:'packing a suitcase'}
const choices=[
  {animal:'owl',item:'alarm',action:'silencing an alarm clock'},
  scene,
  {animal:'crab',item:'pizza',action:'delivering pizza'},
]
const recall={actor:'maya',mime:true,choices:choices.map(({animal})=>({animal}))}
export const callback:Example={
  start:{total:6,callback:{actor:'you',mime:false,cue:scene,choices}},
  guide:room=>room.phase==='reveal'?'Sometimes all three scenes show the same animal. Describe the action too.':
    room.round===1?'Try “A bird in a tuxedo is getting ready for a holiday.” Remember the scene.':
    'Later, Maya presses a lid down and zips it shut. Pick the animal from the first clue.',
  advance:room=>room.round===1?'Try the mime round':undefined,
  move:(room,m)=>{
    if(m.type==='continue'&&room.round===1)return {patch:{round:4,callback:recall}}
    if(m.type!=='answer'||typeof m.value!=='number'||room.round!==4)return
    const votes=[0,0,0]
    votes[m.value]++
    return {patch:{phase:'reveal',answer:m.value,callback:{...recall,result:{correct:1,votes,scene}}},gain:m.value===1?500:0}
  }
}
