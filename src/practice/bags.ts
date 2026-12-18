import type {Example} from './model'

export const bags:Example={
  start:{bags:{
    belt:[[0,4,7],[2,3,8],[1,6,8],[1,3,7],[0,5,8],[2,4,7],
          [0,3,7],[2,6,8],[1,5,7],[2,5,8],[1,4,7],[0,6,8]],
    rule:'Blue',tags:[null,'finn','maya','jo',null,'finn',null,'jo','maya','finn','maya',null],
    quota:3,count:8,target:12,misses:0,
  }},
  guide:r=>r.phase==='play'?'Tag any three blue bags. Jo will take the last one.':
    'In a live round, call out the number if you need someone else’s bag.',
  move:(r,m)=>{
    if(m.type!=='tagBag')return
    const belt=r.bags!
    const tags=[...belt.tags]
    const i=m.slot
    if(belt.belt[i][0]!==0)return {patch:{bags:{...belt,misses:belt.misses+1}},ack:{correct:false}}
    tags[i]=m.take?'you':null
    const count=tags.filter(Boolean).length
    if(count<11)return {patch:{bags:{...belt,tags,count}},ack:{correct:m.take?true:undefined}}
    tags[tags.indexOf(null)]='jo'
    const stars=belt.misses?2:3
    return {patch:{phase:'reveal',bags:{...belt,tags,count:12,stars},team:{hits:stars,total:3,perfect:stars===3?1:0}}}
  }
}
