import type {Difficulty, Topic} from './protocol'

export const difficultyLabels = {
  easy:'Easy', medium:'Medium', hard:'Hard', mixed:'Mixed', adaptive:'Adaptive',
}

// The editor can preview a new level without changing the live room.
export function topicsAtLevel(topics:Topic[],level:Difficulty):Topic[]{
  return topics.map(topic=>{
    const {levels}=topic
    if(!levels)return topic
    if(level!=='mixed'&&level!=='adaptive')return {...topic,...levels[level]}
    return {...topic,
      size:levels.easy.size+levels.medium.size+levels.hard.size,
      fresh:levels.easy.fresh+levels.medium.fresh+levels.hard.fresh}
  })
}
