import type {Difficulty, Topic} from './protocol'

export const difficultyLabels = {
  easy:'Easy', medium:'Medium', hard:'Hard', mixed:'Mixed', adaptive:'Adaptive',
}

export const freshParty = (topics:Topic[]) => topics.reduce((sum,t)=>sum+(t.party??t.fresh),0)

// Adaptive starts easy and moves one step at a time. A specialist card
// may appear even if other levels in the topic still have party questions.
export function specialistRisk(topics:Topic[],difficulty:Difficulty|undefined,rounds:number){
  if(difficulty!=='adaptive')return freshParty(topics)<rounds
  return (['easy','medium','hard'] as const).some((level,i)=>{
    let fresh=0,party=0
    for(const {levels} of topics){
      if(!levels)continue
      fresh+=levels[level].fresh
      party+=levels[level].party??levels[level].fresh
    }
    return party<fresh&&party<rounds-i
  })
}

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
