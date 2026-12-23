import {pictureHits,pictureValid} from '../../shared/picture.mjs'
import type {Example} from './model'

const collage={guide:'maya',items:['compass','boots','tent','flashlight'],columns:3}
const target='4761'

export const picture:Example={
  start:{collage},
  guide:room=>room.phase==='reveal'?'Squares with a check match. Take turns describing the next picture.':
    'Needle in the center. Brown pair below it. Orange triangle bottom left. Beam of light top center.',
  move:(_,move)=>{
    if(move.type!=='answer'||typeof move.value!=='string'||!pictureValid(move.value,3))return
    const rows=[{id:'you',board:move.value},{id:'finn',board:'4781'},{id:'jo',board:'4761'}]
      .map(row=>({...row,hits:pictureHits(row.board,target)}))
    return {patch:{phase:'reveal',answer:move.value,collage:{...collage,target,rows}}}
  }
}
