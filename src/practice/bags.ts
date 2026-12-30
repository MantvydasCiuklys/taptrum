import type {Example} from './model'

export const bags:Example={
  start:{bags:{
    belt:[[0,4,7],[2,3,8],[1,6,8],[1,3,7],[0,5,8],[2,4,7],
          [0,3,7],[2,6,8],[1,5,7],[2,5,8],[1,4,7],[0,6,8]],
    rule:'Blue',tags:[null,'jo','maya','jo',null,null,null,'finn','maya','finn','maya',null],
    quota:3,count:7,target:12,misses:0,
  }},
  guide:r=>{
    if(r.phase==='reveal')return 'Team effort! In a live round, tap a teammate’s bag to request it.'
    if(r.bags?.request)return 'Jo can take a blue bag too. Keep yours or hand it over and tag another.'
    return 'Tag three blue bags. Your teammates take the rest.'
  },
  move:(r,m)=>{
    if(m.type!=='tagBag')return
    const belt=r.bags!
    const tags=[...belt.tags]
    const i=m.slot
    let request=belt.request
    if('reply' in m){
      if(request?.slot!==i||m.request!==request.id)return
      if(m.reply==='give')tags[i]='jo'
      request=undefined
    }else if('take' in m){
      if(belt.belt[i][0]!==0)return {patch:{bags:{...belt,misses:belt.misses+1}},ack:{correct:false}}
      tags[i]=m.take?'you':null
      if(!r.stage&&m.take)request={id:1,slot:i,from:'jo',to:'you'}
    }else return
    const count=tags.filter(Boolean).length
    if(request||tags.filter(id=>id==='you').length<belt.quota)return {
      patch:{stage:'collect',bags:{...belt,tags,count,request}},ack:{correct:'take' in m&&m.take?true:undefined},
    }
    // Leave one yellow bag free for a practice miss. Finn takes yellow,
    // Maya takes coral and Jo can take any blue bag or a star.
    tags.forEach((id,j)=>{if(!id)tags[j]=belt.belt[j][0]===0?'jo':'finn'})
    const stars=belt.misses?2:3
    return {patch:{phase:'reveal',bags:{...belt,tags,count:12,stars,request:undefined},team:{hits:stars,total:3,perfect:stars===3?1:0}}}
  }
}
