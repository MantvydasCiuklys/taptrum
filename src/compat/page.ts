import {noFindings,rewrite,type Missing} from './css'
import {mixColors,readColor} from './color'

const found=noFindings()
const observed=new Set<Element>()

const all=(selector:string)=>{
  try{return [...document.querySelectorAll<HTMLElement>(selector)]}
  catch{return []}
}
function set(el:Element,name:string,tokens:Iterable<number>|undefined){
  const value=tokens?[...tokens].join(' '):''
  if((el.getAttribute(name)??'')===value)return
  if(value)el.setAttribute(name,value)
  else el.removeAttribute(name)
}
function setStyle(el:HTMLElement,name:string,value:string){
  if(el.style.getPropertyValue(name)!==value)el.style.setProperty(name,value)
}

// :has(> .x) looks inside an element. :has(+ .x) and :has(~ .x) look after it.
function holds(el:Element,arg:string){
  try{
    if(!/^[+~]/.test(arg))return !!el.querySelector(':scope '+arg)
    const wanted=arg.slice(1).trim()
    for(let next=el.nextElementSibling;next;next=arg[0]==='~'?next.nextElementSibling:null){
      if(next.matches(wanted))return true
      const [,head,rest]=/^(\S+)\s+(.+)$/.exec(wanted)??[]
      if(rest&&next.matches(head)&&next.querySelector(rest))return true
    }
  }catch{/* a selector this browser can't read never matches */}
  return false
}

function markHas(){
  const marks=new Map<Element,number[]>()
  for(const {id,within,args} of found.has.values()){
    for(const el of all(within)){
      if(args.some(arg=>holds(el,arg)))marks.set(el,[...marks.get(el)??[],id])
    }
  }
  for(const el of all('[data-has]'))if(!marks.has(el))el.removeAttribute('data-has')
  for(const [el,ids] of marks)set(el,'data-has',ids)
}

function innerWidth(el:HTMLElement){
  const style=getComputedStyle(el)
  return el.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)
}

function measure(resize:ResizeObserver){
  const names=new Map<HTMLElement,Set<string>>()
  for(const {selector,name} of found.containers.values()){
    for(const el of all(selector))names.set(el,(names.get(el)??new Set()).add(name))
  }
  for(const el of observed)if(!names.has(el as HTMLElement)){resize.unobserve(el);observed.delete(el)}
  // Outer containers come first, so an inner one has the last word.
  const boxes=[...names.keys()].sort((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1)
  const passed=new Map<Element,Set<number>>()
  for(const box of boxes){
    if(!observed.has(box)){observed.add(box);resize.observe(box)}
    const width=innerWidth(box)
    for(const child of box.children)if('style' in child)setStyle(child as HTMLElement,'--cqi',width/100+'px')
    const mine=[...found.queries.values()].filter(query=>!query.name||names.get(box)!.has(query.name))
    if(!mine.length)continue
    for(const el of box.querySelectorAll('*')){
      const ids=passed.get(el)??new Set()
      for(const {id,min,max} of mine){
        if(width>=min&&width<=max)ids.add(id)
        else ids.delete(id)
      }
      passed.set(el,ids)
    }
  }
  for(const el of all('[data-cq]'))if(!passed.has(el))el.removeAttribute('data-cq')
  for(const [el,ids] of passed)set(el,'data-cq',ids)
}

type Side='width'|'height'
const sized=new Map<HTMLElement,{side:Side;value:string;before:[string,string]}>()

// The last rule that matches wins, like it does for most of the styles here.
function keepShape(){
  const shapes=new Map<HTMLElement,string>()
  for(const {selector,value,media=[]} of found.ratios.values()){
    if(!media.every(query=>matchMedia(query).matches))continue
    for(const el of all(selector)){
      shapes.delete(el)
      shapes.set(el,value)
    }
  }
  // Take back our own sizes first, to see what the styles ask for.
  for(const [el,{side,value,before}] of sized)if(el.style[side]===value)el.style.setProperty(side,...before)
  sized.clear()
  const inOrder=[...shapes].sort(([a],[b])=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1)
  for(const [el,value] of inOrder){
    const style=getComputedStyle(el)
    const written=value.replace(/var\((--[\w-]+)(?:,([^)]*))?\)/g,(_,name:string,other='')=>style.getPropertyValue(name)||other)
    const [across,down=1]=written.replace('auto','').split('/').map(Number)
    const ratio=across/down
    const auto=(side:Side)=>String(el.computedStyleMap?.().get(side))==='auto'
    const fits=(side:Side,length:number,edges:string[])=>{
      const extra=style.boxSizing==='border-box'?0:edges.reduce((sum,edge)=>sum+parseFloat(style.getPropertyValue(edge)),0)
      const size=Math.max(0,length-extra).toFixed(2)+'px'
      const before:[string,string]=[el.style.getPropertyValue(side),el.style.getPropertyPriority(side)]
      el.style.setProperty(side,size,'important')
      sized.set(el,{side,value:el.style[side],before})
    }
    // Drawings have no offsetWidth, only their computed size.
    const width=el.offsetWidth??parseFloat(style.width), height=el.offsetHeight??parseFloat(style.height)
    if(!(ratio>0)||!isFinite(ratio))continue
    if(auto('height')&&width)fits('height',width/ratio,['padding-top','padding-bottom','border-top-width','border-bottom-width'])
    else if(auto('width')&&height)fits('width',height*ratio,['padding-left','padding-right','border-left-width','border-right-width'])
  }
}

function mixAll(){
  for(const {selector,id,first,share,second} of found.mixes.values()){
    for(const el of all(selector)){
      const style=getComputedStyle(el)
      const read=(text:string)=>{
        const [,name,fallback]=/^var\((--[\w-]+)(?:,(.*))?\)$/.exec(text)??[]
        return readColor(name?style.getPropertyValue(name)||fallback||'':text)
      }
      const a=read(first),b=read(second)
      if(a&&b){
        const [red,green,blue,alpha]=mixColors(a,share,b)
        setStyle(el,'--mix-'+id,'rgba('+[red,green,blue,+alpha.toFixed(3)].join()+')')
      }
    }
  }
}

// Fill in what this browser is missing, now and whenever the page changes.
export function keepUp(missing:Missing){
  const page=document.documentElement
  let resizing=0
  const resize=new ResizeObserver(()=>{
    // A resize that follows from our own marks waits for the next frame.
    if(!resizing)resizing=requestAnimationFrame(()=>{resizing=0;refresh()})
  })
  const changes=new MutationObserver(()=>{read();refresh()})
  const watch=()=>changes.observe(page,{subtree:true,childList:true,attributes:true,
    attributeFilter:['class','hidden','open','disabled','aria-pressed','aria-selected','aria-expanded','style']})
  function refresh(){
    changes.disconnect()
    if(missing.has)markHas()
    if(missing.container)measure(resize)
    if(missing.ratio)keepShape()
    if(missing.mix)mixAll()
    watch()
  }
  const seen=new WeakSet<HTMLLinkElement>()
  function read(){
    for(const link of document.querySelectorAll<HTMLLinkElement>('link[rel=stylesheet]')){
      if(seen.has(link)||new URL(link.href).origin!==location.origin)continue
      seen.add(link)
      void fetch(link.href).then(reply=>reply.ok?reply.text():Promise.reject()).then(css=>{
        const style=document.createElement('style')
        style.textContent=rewrite(css,missing,found)
        link.after(style)
        link.media='not all'
        refresh()
      }).catch(()=>{/* the original sheet stays in place */})
    }
  }
  read()
  watch()
}
