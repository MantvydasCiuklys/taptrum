import type {Example} from './model'
import {brainClue,brainGuess,brainHintPoints,brainHit,mergeClues} from '../../shared/brain.mjs'

const first={guesser:'maya',category:'Wild things',word:'penguin'}
const second={guesser:'you',category:'In your bag',word:'pencil'}
const guessClues=[{id:'maya',text:'Graphite'},{id:'jo',text:'Eraser'},{id:'finn',text:'Sharpener'}]

export const brain:Example={
  start:{stage:'write',brain:first},
  guide:room=>{
    if(room.phase==='reveal')return room.brain!.hit?'In a live game everyone gets one turn as guesser.':'Only one guess per turn. Try again with a fresh clue.'
    if(room.stage==='write')return 'Try “waddle” for penguin, or send “ice” to see a match disappear.'
    if(room.brain!.guesser==='you')return 'Use the clues to guess a six-letter word. You might use it to draw.'
    return room.brain!.removed===3?'All three matched! Maya gets the first letter.':'Two players said “ice”. Only your clue gets through.'
  },
  advance:room=>room.stage==='write'?'Try guessing instead':room.brain!.guesser==='maya'?'Let Maya guess':undefined,
  move:(room,m)=>{
    if(room.stage==='write'){
      if(m.type==='continue')return {patch:{stage:'solve',brain:{guesser:'you',category:second.category,
        ...mergeClues(guessClues),length:second.word.length}}}
      if(m.type!=='answer')return
      const {text}=brainClue(m.value,first.word)
      if(!text)return
      const clues=mergeClues([{id:'jo',text:'Ice'},{id:'finn',text:'ice'},{id:'you',text}])
      return {patch:{stage:'solve',brain:{guesser:first.guesser,category:first.category,
        ...clues,length:first.word.length,first:clues.kept.length?undefined:'p'}}}
    }
    const brain=room.brain!
    if(m.type==='continue'&&brain.guesser==='maya'){
      const hit=!!brain.kept?.length
      return {patch:{phase:'reveal',brain:{...brain,word:first.word,guess:hit?first.word:'parrot',hit}},gain:hit?500:0}
    }
    if(m.type!=='answer')return
    if(m.value===0)return {patch:{brain:{...brain,first:second.word[0],hint:true}}}
    const guess=brainGuess(m.value)
    if(!guess)return
    const hit=brainHit(guess,second.word)
    return {patch:{phase:'reveal',brain:{...brain,word:second.word,guess,hit}},gain:hit?(brain.hint?brainHintPoints:1000):0}
  }
}
