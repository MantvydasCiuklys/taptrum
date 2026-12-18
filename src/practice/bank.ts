import {packShot,results,validShot} from '../../shared/bank.mjs'
import type {Example} from './model'

const rink={
  name:'The Ramp',level:0,target:{x:101,y:55},
  bumpers:[{x:89,y:162,r:23},{x:251,y:162,r:23}],
}

export const bank:Example={
  start:{rink},
  guide:room=>room.phase==='play'?'Tap the target to aim. Try about 53% power, then lock in your shot.':
    'Tap a name to trace a shot.',
  move:(_,move)=>{
    if(move.type!=='answer'||typeof move.value!=='number'||!validShot(move.value))return
    const answers={you:move.value,maya:packShot(-18,46),finn:packShot(25,55),jo:packShot(-52,68)}
    const ranking=results(rink,answers).map(({id,distance,closest,gain})=>({id,distance,closest,gain}))
    const now=Date.now()
    return {gain:ranking.find(s=>s.id==='you')?.gain,patch:{
      phase:'reveal',answer:move.value,answers,serverNow:now,rink:{...rink,ranking,launchAt:now+230},
    }}
  },
}
