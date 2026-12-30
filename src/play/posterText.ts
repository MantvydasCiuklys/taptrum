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

export function wrap(ctx:CanvasRenderingContext2D,words:string[],width:number){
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
