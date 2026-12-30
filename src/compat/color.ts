export type Color=[red:number,green:number,blue:number,alpha:number]

// The result of color-mix(in srgb, first share, second).
export function mixColors(first:Color,share:number,second:Color):Color{
  const alpha=first[3]*share+second[3]*(1-share)
  if(!alpha)return [0,0,0,0]
  const channel=(i:0|1|2)=>Math.round((first[i]*first[3]*share+second[i]*second[3]*(1-share))/alpha)
  return [channel(0),channel(1),channel(2),alpha]
}

export function readColor(text:string):Color|undefined{
  const value=text.trim().toLowerCase()
  if(value==='transparent')return [0,0,0,0]
  if(value==='white')return [255,255,255,1]
  if(value==='black')return [0,0,0,1]
  const hex=/^#([\da-f]{3,8})$/.exec(value)?.[1]
  if(hex){
    const full=hex.length<5?[...hex].map(digit=>digit+digit).join(''):hex
    const part=(i:number)=>parseInt(full.slice(i,i+2),16)
    return [part(0),part(2),part(4),full.length===8?part(6)/255:1]
  }
  const parts=/^rgba?\(([^)]+)\)$/.exec(value)?.[1].split(/[\s,/]+/).filter(Boolean)
  if(!parts||parts.length<3)return
  const [red,green,blue,alpha='1']=parts
  return [Number(red),Number(green),Number(blue),alpha.endsWith('%')?parseFloat(alpha)/100:Number(alpha)]
}
