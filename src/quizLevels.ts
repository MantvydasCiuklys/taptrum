import type {Difficulty, Topic} from './protocol'

export const difficultyLabels = {
  easy:'Easy', medium:'Medium', hard:'Hard', mixed:'Mixed', adaptive:'Adaptive',
}

export const freshParty = (topics:Topic[]) => topics.reduce((sum,t)=>sum+(t.party??t.fresh),0)

// The editor can preview a new level without changing the live room.
export function topicsAtLevel(topics:Topic[],level:Difficulty):Topic[]{
  return topics.map(topic=>{
    const {levels}=topic
    if(!levels)return topic
    if(level!=='mixed'&&level!=='adaptive')return {...topic,...levels[level]}
    return {...topic,
      party:Object.values(levels).reduce((sum,l)=>sum+(l.party??l.fresh),0),
      size:levels.easy.size+levels.medium.size+levels.hard.size,
      fresh:levels.easy.fresh+levels.medium.fresh+levels.hard.fresh}
  })
}
