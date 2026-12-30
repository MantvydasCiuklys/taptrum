import {ImageDown} from 'lucide-react'
import {useAlbum,type Offer} from '../Album'

export async function loadArt(url:string){
  const image=new Image()
  image.src=url
  await image.decode()
  return image
}

// toBlob waits for the browser to be idle, which can take seven seconds
// while a game is running. Converting right away takes a fraction of one.
export async function png(canvas:HTMLCanvasElement){
  const [type,data]=canvas.toDataURL('image/png').split(';base64,')
  if(!data)throw new Error('Could not prepare this picture')
  return new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:type.slice(5)})
}

export async function printFrame(height:number,game:string,title:string,detail:string){
  const canvas=document.createElement('canvas')
  const width=canvas.width=1440
  canvas.height=height
  const ctx=canvas.getContext('2d')!
  const [logo]=await Promise.all([
    loadArt('/taptrum.svg'),document.fonts.load('800 96px Manrope'),document.fonts.load('600 30px Inter'),
  ])
  ctx.fillStyle='#101012'
  ctx.fillRect(0,0,width,height)
  ctx.fillStyle='#D2FF54'
  ctx.font='600 30px Inter, sans-serif'
  ctx.letterSpacing='3px'
  ctx.fillText(game.toUpperCase(),58,89)
  ctx.fillStyle='#c9c9d3'
  ctx.textAlign='right'
  ctx.fillText(detail.toUpperCase(),width-56,89)
  ctx.textAlign='left'
  ctx.fillStyle='#fafafd'
  ctx.letterSpacing='-4px'
  ctx.font='800 96px Manrope, sans-serif'
  if(ctx.measureText(title).width>width-112){
    const size=Math.floor(96*(width-112)/ctx.measureText(title).width)
    ctx.font='800 '+size+'px Manrope, sans-serif'
  }
  ctx.fillText(title,54,213,width-108)
  ctx.drawImage(logo,53,height-111,68,68)
  ctx.letterSpacing='-3px'
  ctx.font='800 54px Manrope, sans-serif'
  ctx.fillText('Taptrum',132,height-58)
  return ctx
}

export default function Poster({label='Save poster',...offer}:Offer&{label?:string}){
  const album=useAlbum()
  return <button className="secondary save-poster" type="button" aria-haspopup="dialog"
    onClick={()=>album.preview(offer)}><ImageDown/>{label}</button>
}
