import {linkGuess,linkClue} from '../../shared/links.mjs'
import type {Example} from './model'

const places=['Kitchen','Beach','Stage','Train station']
const clues=['Platform','Surf rock']
export const link:Example={
  start:{stage:'write',links:{places,pair:'01'}},
  guide:r=>r.phase==='reveal'?'In a live game, someone solving your clue earns you 500 more.':
    r.stage==='write'?'Try “salt” for Kitchen and Beach. The names of the places are off limits.':
      'Tap two places under each clue. You can use the same place twice.',
  move:(room,m)=>{
    if(m.type!=='answer')return
    if(room.stage==='write'){
      const {text}=linkClue(m.value,places)
      if(!text)return
      return {patch:{links:{places,clues,board:[clues[1],text,clues[0]]},stage:'vote'}}
    }
    const picks=linkGuess(m.value,2)
    if(!picks)return
    const lines=[
      {id:'you',text:room.links!.board![1],pair:'01',solves:0,attempts:0},
      {id:'maya',text:clues[0],pair:'23',solves:Number(picks[0]==='23'),attempts:1},
      {id:'finn',text:clues[1],pair:'12',solves:Number(picks[1]==='12'),attempts:1},
    ]
    return {patch:{phase:'reveal',answer:m.value,links:{places,clues,lines}},gain:(lines[1].solves+lines[2].solves)*500}
  }
}
