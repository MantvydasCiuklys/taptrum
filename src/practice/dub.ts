import {pilotScene} from '../../shared/dubScene.mjs'
import type {Example} from './model'

export const dub:Example={
  start:{...pilotScene,stage:'write'},
  guide:r=>r.phase==='reveal'?'Your line earned two sample votes. The most popular line gets an encore.':
    r.stage==='write'?'Write the captain’s line. Pick a sound to mix with someone else’s line.':
      'Watch each take, then pick your favorite. You can’t vote for yourself.',
  move:(r,m)=>{
    if(m.type!=='answer')return
    if(r.stage==='write'){
      if(typeof m.value!=='string'||!m.value.trim())return
      const now=Date.now()
      return {patch:{
        stage:'vote',mine:1,dub:{...pilotScene.dub,startedAt:now,effects:[m.effect??0,2,1,5]},serverNow:now,endAt:now+32000,
        choices:['We asked for a trained pilot.',m.value,'Good. Someone who floats.','Finally, a second opinion.'],
      }}
    }
    if(typeof m.value!=='number'||m.value===1)return
    return {gain:200,patch:{
      phase:'reveal',authors:['maya','you','jo','finn'],answer:m.value,
      dub:r.dub?.effects?.[0]?{...r.dub,myCue:0}:r.dub,
      answers:{you:m.value,maya:1,jo:1,finn:0},
    }}
  },
}
