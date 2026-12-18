import type {Example} from './model'
import {clipAt,clipPoints,introLeadIn} from '../../shared/intro.mjs'

// A separate practice melody so hosting afterwards never repeats the sample.
export const intro:Example={
  start:{
    prompt:'Which tune is this?',category:'Practice melody',
    choices:['The Farmer in the Dell','Hot Cross Buns','Ring a Ring o’ Roses','Old MacDonald Had a Farm'],
    intro:{audio:{
      pulse:220,
      lead:'E4:2 D4:2 C4:4 E4:2 D4:2 C4:4 C4 C4 C4 C4 D4 D4 D4 D4 E4:2 D4:2 C4:4',
      bass:'C3:2 G2:2 C3:4 C3:2 G2:2 C3:4 C3:4 G2:4 C3:2 G2:2 C3:4',
    }},
  },
  guide:r=>r.phase==='reveal'?'A correct guess earns more points if you recognize the shorter clip.':
    'Listen to the keyboard and pick a title. The clips grow from 2 to 4 to 7 seconds.',
  move:(r,m)=>{
    if(m.type!=='answer')return
    const elapsed=Date.now()-r.serverNow-introLeadIn
    if(elapsed<0)return
    const bid=clipPoints(clipAt(elapsed))
    return {gain:m.value===1?bid:0,patch:{
      phase:'reveal',correct:1,answer:m.value,answers:{you:m.value,maya:1,finn:3,jo:1},
      intro:{...r.intro,bid,credit:'Traditional English street cry'},
    }}
  },
}
