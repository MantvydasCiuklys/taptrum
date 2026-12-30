import type {Example} from './model'

const boards=[
  {prompt:'Pick a fruit',buttons:['Carrot','Lemon','Onion','Celery'],correct:1},
  {prompt:'Pick a bird',buttons:['Owl','Fox','Bat','Frog'],correct:0},
  {prompt:'Pick a planet',buttons:['Moon','Sun','Comet','Venus'],correct:3},
  {prompt:'Pick a cheese',buttons:['Tea','Latte','Gouda','Espresso'],correct:2},
]
function frame(index:number){
  const {prompt,buttons}=boards[index]
  return {prompt,potato:{
    buttons,count:index,misses:[] as number[],turn:index+1,holder:index%2?'maya':'you',next:index%2?'you':'maya',
    last:index?{id:index%2?'you':'maya',match:boards[index-1].buttons[boards[index-1].correct]}:undefined,
  }}
}

export const potato:Example={
  start:frame(0),
  guide:room=>{
    if(room.phase==='reveal')return 'Two passes earned 200 and escaping the potato earned another 200.'
    const card=room.potato!
    if(card.holder==='maya')return 'The potato is on Maya’s phone. See what happens when she sends it back.'
    if(card.misses.length)return 'A miss briefly freezes your buttons. Try one of the remaining words.'
    return card.turn===1?'Tap the fruit to pass to Maya. There’s no timer in practice.':'One more! Pass the potato back before the round ends.'
  },
  advance:room=>room.potato!.holder==='maya'?'Let Maya pass':undefined,
  move:(room,m)=>{
    const card=room.potato!
    if(m.type==='continue'&&card.holder==='maya')return {patch:frame(2)}
    if(m.type!=='answer'||typeof m.value!=='number'||card.holder!=='you')return
    if(m.value!==boards[card.count].correct){
      const now=Date.now()
      return {patch:{serverNow:now,potato:{...card,misses:[...card.misses,m.value],readyAt:now+900}},ack:{correct:false}}
    }
    if(!card.count)return {patch:frame(1),ack:{correct:true}}
    const last=frame(3)
    return {patch:{...last,phase:'reveal',potato:{...last.potato,correct:boards[3].correct,passes:{you:2,maya:1}}},gain:400,ack:{correct:true}}
  }
}
