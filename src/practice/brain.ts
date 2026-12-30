import type {Example} from './model'
import {brainPair,brainGuess,brainHintPoints,brainHit,mergeClues} from '../../shared/brain.mjs'

const first={guesser:'maya',category:'Wild things',word:'penguin'}
const second={guesser:'you',category:'In your bag',word:'pencil'}
const guessClues=[
  {id:'maya',text:'Graphite'},{id:'maya',text:'Eraser'},
  {id:'jo',text:'Eraser'},{id:'jo',text:'Wood'},
  {id:'finn',text:'Sharpener'},{id:'finn',text:'graphite'},
]

export const brain:Example={
  start:{stage:'write',brain:first},
  guide:room=>{
    const {hit,rescue,guesser,kept}=room.brain!
    if(room.phase==='reveal')return hit?'Take turns guessing. Each matching clue earns its writers 500 points when the guess is right.':
      'Only one guess per turn. Try again with a fresh clue.'
    if(room.stage==='write')return 'Try “waddle” and “ice” for penguin. Using the same clues as your friends helps Maya.'
    if(guesser==='you')return 'Use the shared clues to guess a six-letter word. You might use it to draw.'
    return rescue?'No one matched, so Maya gets one random clue.':
      kept?.length===2?'Both clues matched! Maya gets to see them together.':'Only one of your clues matched. Can Maya work it out?'
  },
  alternative:room=>room.stage==='write'?'Try guessing instead':undefined,
  advance:room=>room.brain!.guesser==='maya'?'Let Maya guess':undefined,
  move:(room,m)=>{
    if(room.stage==='write'){
      if(m.type==='continue')return {patch:{stage:'solve',brain:{guesser:'you',category:second.category,
        ...mergeClues(guessClues),length:second.word.length}}}
      if(m.type!=='answer')return
      const {texts}=brainPair(m.value,m.second,first.word)
      if(!texts)return
      const clues=mergeClues([
        {id:'jo',text:'Waddle'},{id:'jo',text:'Tuxedo'},
        {id:'finn',text:'Ice'},{id:'finn',text:'Antarctica'},
        ...texts.map(text=>({id:'you',text})),
      ])
      const mine=clues.groups.filter(group=>group.authors.includes('you')&&clues.kept.includes(group.text)).map(group=>group.text)
      return {patch:{stage:'solve',brain:{guesser:first.guesser,category:first.category,
        ...clues,mine,length:first.word.length}}}
    }
    const brain=room.brain!
    if(m.type==='continue'&&brain.guesser==='maya'){
      const hit=!brain.rescue
      return {patch:{phase:'reveal',brain:{...brain,word:first.word,guess:hit?first.word:'duck',hit}},
        gain:hit?(brain.kept?.length??0)*500:0}
    }
    if(m.type!=='answer')return
    if(m.value===0)return {patch:{brain:{...brain,first:second.word[0],hint:true}}}
    const guess=brainGuess(m.value)
    if(!guess)return
    const hit=brainHit(guess,second.word)
    return {patch:{phase:'reveal',brain:{...brain,word:second.word,guess,hit}},gain:hit?(brain.hint?brainHintPoints:1000):0}
  }
}
