import type {Room} from '../protocol'
import {pictureName} from '../../shared/plot.mjs'
import Poster,{loadArt,png,printFrame} from './Poster'

const titleCase=(name:string)=>name.replace(/\b\w/g,ch=>ch.toUpperCase())

// A varied grid keeps every print balanced, from two to twelve storytellers.
// All rows fill the full width, with the largest images at the beginning.
async function makeStory(ids:string[],title:string){
  const art=await Promise.all(ids.map(id=>loadArt('/plot/'+id+'.svg')))
  const rows=Math.round(Math.sqrt(ids.length))
  const density=Math.floor(ids.length/rows)
  const counts=Array.from({length:rows},(_,i)=>density+Number(i>=rows-ids.length%rows))
  const gap=9
  const size=(n:number)=>(1328+gap)/n-gap
  const height=260+counts.reduce((sum,n)=>sum+size(n)+gap,0)+142
  const ctx=await printFrame(Math.round(height),'Plot Twist',title,(ids.length-2)+' chapters')
  let top=260,index=0
  for(const count of counts){
    const side=size(count)
    for(let col=0;col<count;col++){
      const left=Math.round(56+col*(side+gap))
      ctx.drawImage(art[index++],left,Math.round(top),Math.round(side),Math.round(side))
    }
    top+=side+gap
  }
  ctx.fillStyle='#B3B3BF'
  ctx.font='600 28px Inter, sans-serif'
  ctx.textAlign='right'
  ctx.letterSpacing='0px'
  ctx.fillText('A story we told together',1384,height-64)
  return png(ctx.canvas)
}

export function storyTitle(room:Room){
  const [place,animal]=room.plot!.chapters[0].pictures.map(id=>titleCase(pictureName(id)))
  return 'The '+animal+' & the '+place
}

export default function SavePoster({room}:{room:Room}){
  const {chapters,credits}=room.plot!
  if(!credits)return null
  const ids=[...chapters.flatMap(chapter=>chapter.pictures),credits]
  const title=storyTitle(room)
  return <Poster name={'Taptrum-'+ids[1]+'-'+ids[0]} describe={title} create={()=>makeStory(ids,title)}/>
}
