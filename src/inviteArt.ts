import {games} from './games'
import {publicNight,type NightIdea} from './nightIdeas'
import type {Game} from './protocol'
import {loadArt} from './play/Poster'

export type CardSource =
  | {kind:'room';code:string;game?:Game}
  | {kind:'game';game:Game;info?:string}
  | {kind:'lineup';ids:Game[];idea?:NightIdea}
type Context=CanvasRenderingContext2D

// Keep the game IDs distinct from any personal details about this night.
// The image needs only public artwork and the QR the host already sees.
export function coverIds(data:CardSource):Game[]{
  if(data.kind==='lineup')return [...new Set(data.ids)].slice(0,3)
  return data.game?[data.game]:['quiz','draw','potato']
}

export async function loadCovers(ids:Game[]){
  const [logo,...covers]=await Promise.all([
    loadArt('/taptrum.svg'),
    ...ids.map(id=>loadArt('/games/'+(ids.length>1?'720/':'')+id+'.webp')),
  ])
  await Promise.all([document.fonts.load('800 92px Manrope'),document.fonts.load('600 42px Inter')]).catch(()=>{})
  return {logo,covers}
}

function rounded(ctx:Context,x:number,y:number,w:number,h:number,r:number){
  ctx.beginPath()
  ctx.moveTo(x+r,y)
  ctx.arcTo(x+w,y,x+w,y+h,r)
  ctx.arcTo(x+w,y+h,x,y+h,r)
  ctx.arcTo(x,y+h,x,y,r)
  ctx.arcTo(x,y,x+w,y,r)
  ctx.closePath()
}

function cover(ctx:Context,art:HTMLImageElement,x:number,y:number,w:number,h:number){
  const scale=Math.max(w/art.width,h/art.height)
  const width=scale*art.width,height=scale*art.height
  ctx.save()
  rounded(ctx,x,y,w,h,36)
  ctx.clip()
  ctx.drawImage(art,x+(w-width)/2,y+(h-height)/2,width,height)
  ctx.restore()
}

function text(ctx:Context,copy:string,x:number,y:number,size:number,width:number,color='#fafafb',bold=false){
  const font=(n:number)=>bold?'800 '+n+'px Manrope, sans-serif':'550 '+n+'px Inter, sans-serif'
  ctx.fillStyle=color
  ctx.letterSpacing=bold?(-size*.037)+'px':'0px'
  ctx.font=font(size)
  const measured=ctx.measureText(copy).width
  if(measured>width)ctx.font=font(Math.max(26,Math.floor(size*width/measured)))
  ctx.fillText(copy,x,y,width)
}

const lime='#d2ff54',soft='#c7c7d0'
export function paintInvite(ctx:Context,source:CardSource,assets:Awaited<ReturnType<typeof loadCovers>>,
  qr:HTMLCanvasElement,domain:string,lan:boolean,story:boolean,caption:string){
  const {logo,covers}=assets
  ctx.canvas.width=1080
  ctx.canvas.height=story?1920:1350
  const top=story?180:0
  const room=source.kind==='room'
  const game=source.kind==='game'?games[source.game]:null
  const lineup=source.kind==='lineup'
  const title=room?'You’re invited':lineup?publicNight(source.idea,source.ids)??'Game night':games[source.game].title
  const label=room?'LIVE ROOM':lineup?source.ids.length+(source.ids.length===1?' GAME':' GAMES'):'GAME PREVIEW'
  ctx.fillStyle='#0f0f12'
  ctx.fillRect(0,0,1080,ctx.canvas.height)
  ctx.translate(0,top)
  ctx.drawImage(logo,60,56,74,74)
  text(ctx,'Taptrum',146,111,56,310,'#fff',true)
  ctx.textAlign='right'
  text(ctx,label,1012,105,28,420,lime)
  ctx.textAlign='left'
  text(ctx,title,64,251,102,950,'#fff',true)
  const description=room?source.game?'Join us for '+games[source.game].title+'.':'Pick a game with us.':
    lineup?source.ids.slice(0,3).map(id=>games[id].title).join(' · ')+(source.ids.length>3?' +'+(source.ids.length-3):''):
    games[source.game].line
  text(ctx,caption.trim()||description,68,318,42,940,soft)
  const height=story?566:442
  if(covers.length===1)cover(ctx,covers[0],64,372,952,height)
  else{
    const triple=covers.length===3
    const side=triple?374:468
    cover(ctx,covers[0],64,372,936-side,height)
    cover(ctx,covers[1],1016-side,372,side,triple?(height-16)/2:height)
    if(triple)cover(ctx,covers[2],1016-side,372+(height+16)/2,side,(height-16)/2)
  }

  const size=story?454:380
  const x=64+size+54,y=372+height+60
  ctx.fillStyle='#fff'
  rounded(ctx,64,y,size,size,32)
  ctx.fill()
  ctx.imageSmoothingEnabled=false
  ctx.drawImage(qr,72,y+8,size-16,size-16)
  const line=1016-x
  const baseline=y+size/2
  text(ctx,room?'Scan to join':lineup?'Scan for the lineup':'Scan to try a round',x,baseline-96,51,line,'#fff',true)
  if(room)text(ctx,source.code,x-2,baseline+26,124,line,lime,true)
  else if(game&&source.kind==='game'){
    text(ctx,game.min+'–12 players · '+game.duration,x,baseline+(source.info?-24:3),48,line,lime,true)
    if(source.info)text(ctx,source.info,x,baseline+30,39,line,'#fff')
  }else text(ctx,'Host your own',x,baseline+3,59,line,lime,true)
  text(ctx,domain,x,baseline+90,36,line,'#fff')
  text(ctx,lan?'Use the same Wi-Fi.':'No app needed.',x,baseline+142,35,line,soft)
}
