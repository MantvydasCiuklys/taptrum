import type {Example} from './model'

// Maya and Finn have already set the two mirrors across the top.
const solution=[1,-1,1,-1]
export const beacon:Example={
  start:{beacon:{
    board:{size:5,entry:[-1,3],exit:[5,4],mirrors:[[1,1],[3,1],[1,3],[3,4]]},
    owners:['maya','finn','you','you'],angles:[1,-1,0,0],changes:0,
  }},
  guide:r=>{
    const {angles,changes}=r.beacon!
    if(r.phase==='reveal')return changes?'The star is lit! Try again with no changes for three stars.':'Perfect! In a live game, everybody aims their own mirrors.'
    if(angles[2]!==1)return 'Choose the rising diagonal on C to send the beam up to A.'
    return 'Now choose the falling diagonal on D to reach the star.'
  },
  move:(r,m)=>{
    if(m.type!=='aim')return
    const base=r.beacon!
    const angles=[...base.angles]
    const changes=base.changes+Number(!!angles[m.slot]&&angles[m.slot]!==m.angle)
    angles[m.slot]=m.angle
    const next={...base,angles,changes}
    if(!solution.every((a,i)=>angles[i]===a))return {patch:{beacon:next}}
    const stars=changes?2:3
    return {patch:{phase:'reveal',beacon:{...next,solution,stars,aligned:4},team:{hits:stars,total:3,perfect:changes?0:1}}}
  },
}
