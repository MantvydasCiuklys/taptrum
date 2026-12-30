import type {Example} from './model'
import {compose} from '../play/boothAudio'

export const soundbooth:Example={
  start:{prompt:'A vending machine trying not to sneeze',stage:'write',booth:{entries:[]}},
  guide:room=>room.phase==='reveal'?'Each vote earns the owner 100 points.':
    room.stage==='write'?'Tap a few sound pads. Preview and share your take. The practice booth never uses the mic.':
    'Listen to the clips, then vote for another player’s take.',
  move:(room,move)=>{
    if(move.type!=='answer')return
    const {value}=move
    if(room.stage==='write'){
      if(typeof value!=='string')return
      const samples=[compose(['Whoosh','Pop']),compose(['Rattle','Squeak','Crash']),compose(['Boing','Pop','Pop'])]
      const mine=value==='pass'?undefined:1
      if(mine!==undefined)samples.splice(mine,0,value)
      return {patch:{stage:'vote',booth:{samples,mine,entries:samples.map(()=>({}))}}}
    }
    const {samples,entries,mine}=room.booth!
    if(value!=='pass'&&(typeof value!=='number'||value===mine||!entries[value]))return
    const authors=mine===undefined?['maya','finn','jo']:['maya','you','finn','jo']
    const votes=mine===undefined?[2,1,0]:[1,2,0,0]
    if(typeof value==='number')votes[value]++
    return {gain:mine===undefined?0:100*votes[mine],patch:{
      phase:'reveal',answer:value,booth:{samples,mine,entries:authors.map((author,i)=>({author,votes:votes[i]}))}
    }}
  },
}
