import {redraw} from '../Drawing'
import type {ChainEntry,Stroke} from '../protocol'
import {png,printFrame} from './Poster'

type Pen=CanvasRenderingContext2D
const ink='#101012',lime='#d2ff54'
const left=56,top=260,footer=148,gap=24
const full=1328,rail=128,panel=full-rail
const pictureHeight=(width:number)=>width*5/8
const index=(n:number)=>String(n).padStart(2,'0')

function picture(ctx:Pen,source:Stroke[]|HTMLCanvasElement,x:number,y:number,width:number){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(width/800,width/800)
  // Stroke caps at the very edges must stay inside the original paper.
  ctx.beginPath()
  ctx.rect(0,0,800,500)
  ctx.clip()
  if(Array.isArray(source))redraw(ctx,source)
  else {
    ctx.fillStyle='white'
    ctx.fillRect(0,0,800,500)
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(source,0,0,800,500)
  }
  ctx.restore()
}

// Number tabs sit entirely in the binding, leaving the entire drawing intact.
function tab(ctx:Pen,n:number,y:number,height:number,caption:boolean){
  ctx.save()
  ctx.translate(left,y)
  const color=caption?lime:'#fafafd'
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.moveTo(0,0)
  ctx.lineTo(108,0)
  ctx.lineTo(108,78)
  ctx.lineTo(90,96)
  ctx.lineTo(0,96)
  ctx.fill()
  ctx.textAlign='center'
  ctx.fillStyle=ink
  ctx.letterSpacing='-2px'
  ctx.font='800 55px Manrope, sans-serif'
  ctx.fillText(index(n),53,68)
  // A fading halftone continues the ink down the spine of each panel.
  ctx.fillStyle=color
  ctx.globalAlpha=.6
  const rows=Math.min(14,Math.floor((height-109)/15))
  for(let j=0;j<rows;j++){
    const r=4.4*(1-j/rows)
    ctx.beginPath()
    for(let i=0;i<7;i++){
      ctx.moveTo(9+i*15+r,116+j*15)
      ctx.arc(9+i*15,116+j*15,r,0,Math.PI*2)
    }
    ctx.fill()
  }
  ctx.restore()
}

function sign(ctx:Pen,story=false){
  ctx.save()
  ctx.translate(left+full,ctx.canvas.height-78)
  // Slanted printer's marks follow the cut of the Taptrum monogram.
  ctx.transform(1,0,-.46,1,-13,0)
  if(story){
    ctx.fillStyle=lime
    ctx.fillRect(-227,-28,227,56)
    ctx.fillRect(-249,-28,12,56)
    ctx.fillRect(-265,-28,6,56)
    ctx.transform(1,0,.46,1,0,0)
    ctx.font='800 30px Manrope, sans-serif'
    ctx.letterSpacing='2px'
    ctx.textAlign='center'
    ctx.fillStyle=ink
    ctx.fillText('THE END',-113,11)
  }else{
    const colors=['#f13356','#ff8b29','#ffdc35','#36d988','#3283ff','#9d55f8']
    colors.forEach((color,i)=>{
      ctx.fillStyle=color
      ctx.fillRect((i-colors.length)*48+8,-24,40,48)
    })
  }
  ctx.restore()
}

export async function makeDrawing(canvas:HTMLCanvasElement,round:number){
  const ctx=await printFrame(top+pictureHeight(full)+footer,'Sketch It','Quick sketch','Round '+index(round))
  picture(ctx,canvas,left,top,full)
  sign(ctx)
  return png(ctx.canvas)
}

export async function makeSketches(sketches:Stroke[][]){
  const count=sketches.length
  const width=count>1?panel:full
  const height=pictureHeight(width)
  const ctx=await printFrame(top+count*height+(count-1)*gap+footer,'Sketch Relay','My sketchbook',
    count===1?'1 drawing':count+' drawings')
  sketches.forEach((strokes,i)=>{
    const y=top+i*(height+gap)
    if(count>1)tab(ctx,i+1,y,height,false)
    picture(ctx,strokes,left+full-width,y,width)
  })
  sign(ctx)
  return png(ctx.canvas)
}

// Break a long unspaced word only at complete characters, including joined
// emoji. Keep the fallback for older WebKit without Intl.Segmenter.
function clusters(word:string){
  if(typeof Intl.Segmenter==='function'){
    const graphemes=new Intl.Segmenter(undefined,{granularity:'grapheme'})
    return Array.from(graphemes.segment(word),s=>s.segment)
  }
  const parts:string[]=[]
  for(const c of word){
    if(parts.length&&(/^[\p{M}\p{Emoji_Modifier}\u200d]$/u.test(c)||parts.at(-1)?.endsWith('\u200d')))parts[parts.length-1]+=c
    else parts.push(c)
  }
  return parts
}

function wrap(ctx:Pen,words:string[],width:number){
  const lines:string[]=[]
  let line=''
  for(const word of words){
    const candidate=line?line+' '+word:word
    if(ctx.measureText(candidate).width<=width){line=candidate;continue}
    if(line)lines.push(line)
    if(ctx.measureText(word).width<=width){line=word;continue}
    line=''
    for(const glyph of clusters(word)){
      if(line&&ctx.measureText(line+glyph).width>width){
        lines.push(line)
        line=''
      }
      line+=glyph
    }
  }
  return [...lines,line]
}

const typeface=(size:number)=>'800 '+size+'px Manrope, Inter, system-ui, sans-serif'
const column=panel-234
const maxTextHeight=330

function typeset(ctx:Pen,text:string){
  const words=text.trim().split(/\s+/u)
  const rtl=/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u.test(text.match(/\p{L}/u)?.[0]??'')
  ctx.direction=rtl?'rtl':'ltr'
  ctx.textAlign='center'
  ctx.letterSpacing='0px'
  for(let size=76;;size-=4){
    ctx.font=typeface(size)
    let lines=wrap(ctx,words,column)
    // Pull a short final line back into balance without splitting words
    // that fit the full measure.
    if(lines.length>1){
      let low=Math.max(...words.map(word=>ctx.measureText(word).width))
      let high=column
      while(high-low>5){
        const mid=(low+high)/2
        const balanced=wrap(ctx,words,mid)
        if(balanced.length>lines.length)low=mid
        else {high=mid;lines=balanced}
      }
    }
    const metrics=lines.map(line=>ctx.measureText(line))
    const ascent=Math.max(size*.75,...metrics.map(m=>m.actualBoundingBoxAscent))
    const descent=Math.max(size*.12,...metrics.map(m=>m.actualBoundingBoxDescent))
    const leading=Math.max(size*1.24,ascent+descent+size*.16)
    const block=ascent+descent+(lines.length-1)*leading
    if(block>maxTextHeight&&size>40)continue
    const widest=Math.max(...metrics.map(m=>Math.max(m.width,2*m.actualBoundingBoxLeft,2*m.actualBoundingBoxRight)))
    const scale=Math.min(1,maxTextHeight/block,column/widest)
    return {size,lines,leading,scale,rtl,first:ascent-block/2,height:Math.max(184,Math.ceil(block*scale)+88)}
  }
}

function quotes(ctx:Pen,x:number,y:number,side:1|-1){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(side,side)
  for(let i=0;i<2;i++){
    ctx.beginPath()
    ctx.moveTo(0,46)
    ctx.lineTo(0,29)
    ctx.quadraticCurveTo(0,8,23,0)
    ctx.lineTo(27,10)
    ctx.quadraticCurveTo(13,16,13,24)
    ctx.lineTo(25,24)
    ctx.lineTo(25,46)
    ctx.fill()
    ctx.translate(34,0)
  }
  ctx.restore()
}

function caption(ctx:Pen,type:ReturnType<typeof typeset>,y:number){
  const {size,lines,leading,scale,rtl,first,height}=type
  ctx.save()
  ctx.translate(left+rail,y)
  ctx.fillStyle=lime
  ctx.fillRect(0,0,panel,height)
  ctx.fillStyle=ink
  quotes(ctx,32,32,1)
  quotes(ctx,panel-32,height-32,-1)
  ctx.translate(panel/2,height/2)
  ctx.scale(scale,scale)
  ctx.font=typeface(size)
  ctx.direction=rtl?'rtl':'ltr'
  ctx.textAlign='center'
  ctx.letterSpacing='0px'
  lines.forEach((line,i)=>ctx.fillText(line,0,first+i*leading))
  ctx.restore()
}

export async function makeStrip(entries:ChainEntry[],number:number){
  const letters=entries.map(entry=>entry.text??'').join('')||' '
  await Promise.all(['Manrope','Inter'].map(font=>document.fonts.load('800 76px '+font,letters)))
  const measure=document.createElement('canvas').getContext('2d')!
  // Missed turns can leave consecutive drawings or consecutive captions.
  // At most three 750px drawings and three 418px captions fit in 4032px.
  type Page={strokes:Stroke[];height:number}|ReturnType<typeof typeset>
  const pages=entries.map<Page>(entry=>entry.strokes?
    {strokes:entry.strokes,height:pictureHeight(panel)}:typeset(measure,entry.text??''))
  const height=top+footer+pages.reduce((sum,page)=>sum+page.height,0)+(pages.length-1)*gap
  const ctx=await printFrame(height,'Sketch Relay','Story '+index(number),
    pages.length+(pages.length===1?' panel':' panels'))
  let y=top
  pages.forEach((page,i)=>{
    tab(ctx,i+1,y,page.height,!('strokes' in page))
    if('strokes' in page)picture(ctx,page.strokes,left+rail,y,panel)
    else caption(ctx,page,y)
    y+=page.height+gap
  })
  sign(ctx,true)
  return png(ctx.canvas)
}
