import {moodPin,moodPoints} from '../../shared/mood.mjs'
import type {Example} from './model'

// An example outside the live deck, including a reason to compare the
// predictions when the target appears on the shared display.
export const mood:Example={
  start:{
    prompt:'A midnight swim in a freezing lake',featured:'maya',
    axes:['Dread it','Love it','Skip it','Jump in'],
  },
  guide:room=>room.phase==='reveal'
    ? 'Maya loves the idea, but she’d stay on shore. The closer your pin is to hers, the more you score.'
    : 'Maya loves a good adventure, but hates cold water. Where would she put her pin?',
  move:(_,m)=>{
    if(m.type!=='answer'||typeof m.value!=='number')return
    const target=moodPin(81,18)
    return {
      patch:{
        phase:'reveal',answer:m.value,
        answers:{you:m.value,maya:target,finn:moodPin(32,27),jo:moodPin(70,50)},
      },
      gain:moodPoints(m.value,target),
    }
  },
}
