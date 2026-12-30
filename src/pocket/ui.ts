import {isEnabled,play,toggle,unlock} from '../sound'

const paths={
  audio:'M3 9h4l6-5v16l-6-5H3zM17 8q4 4 0 8M20 5q6 7 0 14',
  mute:'M3 9h4l6-5v16l-6-5H3zM17 10l5 5m0-5-5 5',
  arrow:'M5 12h14m-7-7 7 7-7 7',
  back:'M19 12H5m7-7-7 7 7 7',
  chevron:'m9 6 6 6-6 6',
  pause:'M8 5v14M16 5v14',
  check:'m5 12 4 4L19 6',
  play:'M5 4v16l14-8Z',
  plus:'M5 12h14M12 5v14',
  minus:'M5 12h14',
  swap:'M3 9h17m-4-4 4 4-4 4M21 16H4m4-4-4 4 4 4',
  undo:'M9 6 3 12l6 6M3 12h12a5 5 0 0 1 5 5',
  phone:'M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2m3 17h2',
  lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2m1 0V7a5 5 0 0 1 10 0v3m-5 4v3',
  wifi:'M2 9q10-9 20 0M6 13q6-5 12 0m-9 4q3-2 6 0m-3 3h.1',
  again:'M4 4v6h6M4 10a8 8 0 1 1 1 6',
}
type Icon=keyof typeof paths
export function icon(name:Icon){
  return '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
}
type Run=()=>void
const handlers=new Map<number,Run>()
let nextId=0
export function command(run:Run){
  const id=++nextId
  handlers.set(id,run)
  return ' type="button" data-go="'+id+'"'
}
export function button(label:string,run:Run,kind='main',symbol?:Icon){
  return '<button '+command(run)+' class="'+kind+'">'+label+(symbol?icon(symbol):'')+'</button>'
}

function audio(button:HTMLButtonElement){
  button.setAttribute('aria-label',isEnabled()?'Mute game sounds':'Enable game sounds')
  button.innerHTML=icon(isEnabled()?'audio':'mute')
}
function changeAudio(){
  const button=stage.querySelector<HTMLButtonElement>('.mute')!
  if(toggle())play('tap')
  audio(button)
}

const stage=document.querySelector<HTMLDivElement>('#stage')!
let lastMouseDown=0
stage.addEventListener('pointerdown',()=>{lastMouseDown=nextId})
stage.addEventListener('click',event=>{
  const target=(event.target as HTMLElement).closest('button')
  const id=Number(target?.dataset.go)
  if(!target||target.disabled||!id)return
  // An expired card may have been replaced under the player's finger.
  if(event.detail>0&&lastMouseDown&&id>lastMouseDown)return
  if(!target.classList.contains('mute'))unlock()
  handlers.get(id)?.()
})

let hide:Run|undefined
let privateScreen=false
let escape:Run|undefined
let cancel:Run|undefined
let home:(discard:boolean)=>void
let leaving=false
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||event.repeat||!escape)return
  event.preventDefault()
  escape()
})
function onLeave(){hide?.()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)onLeave()})
document.addEventListener('freeze',onLeave)
window.addEventListener('blur',()=>{if(privateScreen)onLeave()})
window.addEventListener('pagehide',onLeave)
window.addEventListener('popstate',()=>{
  // A phone's Back gesture can be accidental. Mask the question or freeze
  // the timer before showing the menu, and leave this hand resumable.
  if(!leaving)onLeave()
  home(leaving)
  leaving=false
})
export function setHome(run:(discard:boolean)=>void){home=run}
export function begin(start:Run){
  if(!history.state?.pocket)try{history.pushState({pocket:true},'')}catch{/* Keep in-app navigation. */}
  start()
}
export function exit(){
  if(history.state?.pocket){
    leaving=true
    history.back()
  }else home(true)
}
export function show(create:()=>string,opts:{away?:Run;escape?:Run;keepFocus?:boolean;private?:boolean}={}){
  cancel?.()
  cancel=undefined
  hide=opts.away
  privateScreen=!!opts.private
  escape=opts.escape??exit
  handlers.clear()
  const listScroll=opts.keepFocus&&stage.querySelector('.marks')?.scrollTop
  const focus=opts.keepFocus&&document.activeElement instanceof HTMLButtonElement?
    [...stage.querySelectorAll('button')].indexOf(document.activeElement):-1
  // Only internal markup and the bundled English cards reach this element.
  stage.innerHTML=create()
  document.body.classList.toggle('in-game',!!stage.querySelector('.game'))
  const mute=stage.querySelector<HTMLButtonElement>('.mute')
  if(mute)audio(mute)
  const heading=stage.querySelector('h1')!
  heading.tabIndex=-1
  if(listScroll)stage.querySelector('.marks')!.scrollTop=listScroll
  if(focus>=0)stage.querySelectorAll('button')[focus]?.focus({preventScroll:true})
  else{
    heading.focus({preventScroll:true})
    window.scrollTo(0,0)
  }
}
export function frame(name:string,body:string,actions:string,back:Run=exit,isLive=false){
  const control=isLive?'Pause':'Games'
  return '<section class="game"><nav><button class="bare" '+command(back)+'>'+icon(isLive?'pause':'back')+control+
    '</button><span>'+name+'</span><button class="mute" '+command(changeAudio)+'></button></nav><div class="body">'+body+'</div><div class="actions">'+actions+'</div></section>'
}
export const title=(top:string,heading:string,info='')=>
  (top?'<span class="over">'+top+'</span>':'')+'<h1>'+heading+'</h1>'+(info?'<p>'+info+'</p>':'')
export const meter='<div class="meter" aria-hidden="true"><div></div></div><strong class="count" role="timer"></strong>'

export function runClock(ms:number,total:number,end:Run){
  const text=stage.querySelector<HTMLElement>('.count')!
  const bar=stage.querySelector<HTMLElement>('.meter>div')!
  const deadline=performance.now()+ms
  let task=0
  function left(){return Math.max(0,deadline-performance.now())}
  function tick(){
    const remaining=left()
    if(remaining<=0){
      play('buzz')
      try{
        if(isEnabled()&&!document.hidden&&!JSON.parse(localStorage.getItem('taptrum-device')??'{}').quiet)
          navigator.vibrate?.(85)
      }catch{/* Optional device feedback. */}
      end()
      return
    }
    const display=Math.ceil(remaining/1000)+'s'
    if(text.textContent!==display){
      text.textContent=display
      if(remaining<=3000)play('tick')
    }
    bar.style.transform='scaleX('+(remaining/total)+')'
    bar.parentElement!.classList.toggle('last',remaining<=3000)
    task=requestAnimationFrame(tick)
  }
  task=requestAnimationFrame(tick)
  cancel=()=>cancelAnimationFrame(task)
  return left
}
export function options(legend:string,items:string[],selected:number,pick:(n:number)=>void){
  return '<fieldset><legend>'+legend+'</legend><div class="choices">'+items.map((item,i)=>
    '<button '+command(()=>pick(i))+' aria-pressed="'+(i===selected)+'">'+item+'</button>').join('')+'</div></fieldset>'
}
export function pauseGame(label:string,resume:Run){
  show(()=>frame(label,title('On hold','Paused','Ready when you are.'),
    button('Resume',resume,'main','play')+button('End game',exit,'text')),{escape:resume})
}
export function setup(label:string,cover:string,rules:string,config:string,start:Run,action='Start'){
  return frame('Pocket games','<img class="cover" src="/games/256/'+cover+'.webp" alt="">'+
    title('',label,rules)+config,button(action,start,'main','arrow'))
}
