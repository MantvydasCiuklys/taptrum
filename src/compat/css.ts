// Rewrites a stylesheet for a browser that lacks some newer features. The
// parts that depend on the page become attributes and variables, which
// ./page.ts keeps up to date.

export type Missing={is:boolean;has:boolean;container:boolean;viewport:boolean;mix:boolean;transforms:boolean;ratio:boolean;sides:boolean}
export type Has={within:string;args:string[]}
export type Query={name:string;min:number;max:number}
// A shape can depend on the screen, so it carries the media queries around it.
export type Ratio={selector:string;value:string;media?:string[]}
export type Mix={selector:string;id:number;first:string;share:number;second:string}

export type Findings={
  has:Map<string,Has&{id:number}>
  queries:Map<string,Query&{id:number}>
  containers:Map<string,{selector:string;name:string}>
  mixes:Map<string,Mix>
  ratios:Map<string,Ratio>
}
export const noFindings=():Findings=>({has:new Map(),queries:new Map(),containers:new Map(),mixes:new Map(),ratios:new Map()})

// Finds the end of a string, comment or bracket that starts at this point.
function skip(text:string,at:number):number{
  const char=text[at]
  if(char==='\\')return at+2
  if(char==='"'||char==="'"){
    let end=at+1
    while(end<text.length&&text[end]!==char)end+=text[end]==='\\'?2:1
    return end+1
  }
  if(char==='/'&&text[at+1]==='*'){
    const end=text.indexOf('*/',at+2)
    return end<0?text.length:end+2
  }
  if(char==='('||char==='['||char==='{'){
    const close=char==='('?')':char==='['?']':'}'
    let end=at+1
    while(end<text.length&&text[end]!==close)end=skip(text,end)
    return end+1
  }
  return at+1
}

export function split(text:string,separator:string):string[]{
  const parts:string[]=[]
  let start=0,at=0
  while(at<text.length){
    if(text[at]===separator){parts.push(text.slice(start,at));start=at+1;at++}
    else at=skip(text,at)
  }
  parts.push(text.slice(start))
  return parts.map(part=>part.trim()).filter(Boolean)
}

// The first use of a function outside strings, such as :has( or color-mix(.
function findCall(text:string,name:string):{start:number;end:number;arg:string}|undefined{
  const opening=name+'('
  let start=text.indexOf(opening)
  while(start>0&&/[\w-]/.test(text[start-1])&&!name.startsWith(':'))start=text.indexOf(opening,start+1)
  if(start<0)return
  const open=start+name.length
  const end=skip(text,open)
  return {start,end,arg:text.slice(open+1,end-1)}
}

// .a:is(.b,.c) becomes .a.b and .a.c, and :not(.a,.b) becomes :not(.a):not(.b).
export function expandLists(selector:string):string[]{
  const name=[':is',':where'].find(name=>selector.includes(name+'('))
  const call=name&&findCall(selector,name)
  if(call)return split(call.arg,',').flatMap(option=>{
    const before=selector.slice(0,call.start), after=selector.slice(call.end)
    // An element name has to come before the classes it is joined to.
    const joined=/^[a-z]/i.test(option)&&/[\w\])-]$/.test(before)
      ?before.replace(/[^\s>+~(]*$/,compound=>option+compound):before+option
    return expandLists(joined+after)
  })
  return [selector.replace(/:not\(([^()]*,[^()]*)\)/g,(_,list:string)=>split(list,',').map(item=>':not('+item+')').join(''))]
}

// Everything before the element that :has() describes, as its own selector.
function subject(before:string):string{
  let open=-1
  const stack:number[]=[]
  for(let i=0;i<before.length;i++){
    if(before[i]==='(')stack.push(i)
    else if(before[i]===')')stack.pop()
  }
  if(stack.length)open=stack[0]
  const outside=(open<0?before:before.slice(0,open).replace(/::?[\w-]+$/,'')).replace(/\[data-has~="\d+"\]/g,'')
  return !outside||/[\s>+~]$/.test(outside)?outside+'*':outside
}

export function rewriteHas(selector:string,found:Findings['has']):string{
  for(let call=findCall(selector,':has');call;call=findCall(selector,':has')){
    const within=subject(selector.slice(0,call.start))
    const key=within+'|'+call.arg
    let entry=found.get(key)
    if(!entry)found.set(key,entry={id:found.size,within,args:split(call.arg,',')})
    selector=selector.slice(0,call.start)+'[data-has~="'+entry.id+'"]'+selector.slice(call.end)
  }
  return selector
}

// Adds an attribute to the last element of a selector, before any ::before.
function mark(selector:string,attribute:string):string{
  const at=selector.search(/::?(before|after|marker|placeholder|selection|backdrop|-webkit-(?!any)[\w-]+|-moz-(?!any)[\w-]+)(?![\w(-])[^\s>+~]*$/)
  return at<0?selector+attribute:selector.slice(0,at)+attribute+selector.slice(at)
}

export function readQuery(prelude:string):Query|undefined{
  const [,name='',conditions='']=/^@container\s*([\w-]*)\s*(.*)$/.exec(prelude)??[]
  const query:Query={name,min:0,max:Infinity}
  for(const part of conditions.split(/\s+and\s+/)){
    const found=/^\(\s*(?:width\s*(<=|>=|<|>)\s*([\d.]+)px|(min|max)-width\s*:\s*([\d.]+)px)\s*\)$/.exec(part)
    if(!found)return
    const size=Number(found[2]??found[4])
    if(found[3]==='min'||found[1]?.startsWith('>'))query.min=Math.max(query.min,found[1]==='>'?size+.01:size)
    else query.max=Math.min(query.max,found[1]==='<'?size-.01:size)
  }
  return query
}

const units=(value:string)=>value.replace(/(-?(?:\d*\.)?\d+)cq[iw]\b/g,'calc($1*var(--cqi,1vw))')

function mixes(value:string,selector:string,found:Findings['mixes']):string{
  for(let call=findCall(value,'color-mix');call;call=findCall(value,'color-mix')){
    const [,first,second]=split(call.arg,',')
    const [,color,share]=/^(.*?)\s+([\d.]+)%$/.exec(first)??[]
    if(!color||!second)return value.slice(0,call.start)+'transparent'+value.slice(call.end)
    const key=selector+'|'+call.arg
    let entry=found.get(key)
    if(!entry)found.set(key,entry={selector,id:found.size,first:color,share:Number(share)/100,second})
    value=value.slice(0,call.start)+'var(--mix-'+entry.id+',transparent)'+value.slice(call.end)
  }
  return value
}

// Pseudo-elements and passing states take their color from the element.
const plain=(selector:string)=>selector
  .replace(/::?(before|after|marker|placeholder|backdrop|selection)\b|::-[\w-]+/g,'')
  .replace(/:(hover|active|focus-visible|focus-within|focus)\b/g,'')||'*'

// inset and the two-sided margins and paddings, written out side by side.
function sides(name:string,value:string){
  const [first,second=first,third=first,fourth=second]=split(value,' ').filter(Boolean)
  if(name==='inset')return `top:${first};right:${second};bottom:${third};left:${fourth}`
  if(/^(margin|padding|inset)-(block|inline)$/.test(name))return `${name}-start:${first};${name}-end:${second}`
}

function declarations(body:string,selector:string,missing:Missing,found:Findings,media:string[]):string{
  const list=split(body,';').map(declaration=>{
    const colon=declaration.indexOf(':')
    return [declaration.slice(0,colon).trim(),declaration.slice(colon+1).trim()] as const
  })
  const moved=list.some(([name])=>name==='transform')
  return list.map(([name,value])=>{
    if(missing.container){
      if(name==='container'||(name==='container-type'&&value!=='normal')){
        const [label,type]=name==='container'?value.split('/').map(part=>part.trim()):['',value]
        if(type)found.containers.set(selector+'|'+label,{selector:plain(selector),name:label})
        return ''
      }
      value=units(value)
    }
    if(missing.ratio&&name==='aspect-ratio')found.ratios.set([selector,value,...media].join(),{selector:plain(selector),value,...(media.length?{media}:{})})
    if(missing.viewport)value=value.replace(/(\d)[dsl](v(?:h|w|min|max))\b/g,'$1$2')
    if(missing.mix)value=mixes(value,plain(selector),found.mixes)
    if(missing.transforms&&!moved&&(name==='translate'||name==='scale'||name==='rotate')&&value!=='none')
      return 'transform:'+name+'('+split(value,' ').join(',')+')'
    return missing.sides&&sides(name,value)||name+':'+value
  }).filter(Boolean).join(';')
}

export function rewrite(css:string,missing:Missing,found:Findings,attribute='',media:string[]=[]):string{
  let out='',at=0
  while(at<css.length){
    let end=at
    while(end<css.length&&css[end]!=='{'&&css[end]!==';'&&css[end]!=='}')end=skip(css,end)
    const prelude=css.slice(at,end).replace(/\/\*[^]*?\*\//g,'').trim()
    if(css[end]!=='{'){
      if(prelude)out+=prelude+';'
      at=end+1
      continue
    }
    const close=skip(css,end), body=css.slice(end+1,close-1)
    at=close
    if(/^@(media|supports|layer)\b/.test(prelude)){
      const within=prelude.startsWith('@media')?[...media,prelude.slice(6).trim()]:media
      out+=prelude+'{'+rewrite(body,missing,found,attribute,within)+'}'
    }
    else if(/^@container\b/.test(prelude)&&missing.container){
      const query=readQuery(prelude)
      if(!query)continue
      const key=[query.name,query.min,query.max].join()
      let entry=found.queries.get(key)
      if(!entry)found.queries.set(key,entry={...query,id:found.queries.size})
      out+=rewrite(body,missing,found,attribute+'[data-cq~="'+entry.id+'"]',media)
    }
    else if(/^@container\b/.test(prelude))out+=prelude+'{'+rewrite(body,missing,found,attribute,media)+'}'
    else if(/^@(-\w+-)?keyframes\b/.test(prelude))out+=prelude+'{'+rewrite(body,{...missing,is:false,has:false,mix:false},found)+'}'
    else if(prelude.startsWith('@'))out+=prelude+'{'+body+'}'
    else{
      let selectors=split(prelude,',')
      if(missing.is)selectors=selectors.flatMap(expandLists)
      if(missing.has)selectors=selectors.map(selector=>rewriteHas(selector,found.has))
      if(attribute)selectors=selectors.map(selector=>mark(selector,attribute))
      // One selector the browser can't read would discard its neighbors.
      const text=[...new Set(selectors)].join(',')
      const rules=declarations(body,text,missing,found,media)
      if(rules)out+=text+'{'+rules+'}'
    }
  }
  return out
}
