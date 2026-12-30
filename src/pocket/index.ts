import './pocket.css'
import {savePack,supported} from './register'
import {begin,button,command,icon,setHome,show,title} from './ui'
import {sceneSprint,nameThree} from './timed'
import {oddQuestion} from './odd'
import {endHand,loadHand} from './session'

const direct=location.pathname==='/pocket.html'
const back=document.querySelector<HTMLButtonElement>('#return')!
const status=document.querySelector<HTMLDivElement>('#status')!
const connected=()=>navigator.onLine!==false
let checking=false
let issue=!direct
let saved=false
const list=[
  {name:'Name Three',players:'1+',detail:'Beat the clock in five quick rounds.',cover:'potato',run:nameThree},
  {name:'Scene Sprint',players:'2+',detail:'Act it out in silence. Try a twist.',cover:'mime',run:sceneSprint},
  {name:'Odd Question',players:'3–12',detail:'Spot who got a different question.',cover:'imposter',run:oddQuestion},
]
function network(){
  const online=connected()&&!issue
  document.body.classList.toggle('offline',!online)
  back.disabled=checking
  back.innerHTML=icon(online?'arrow':'again')+
    (checking?'Checking…':!online?'Try again':direct?'All games':'Reconnect')
  status.textContent=!online?'Reconnect to play in live rooms.':
    !direct?'Connection available. Reconnect when you’re ready.':''
  const note=document.querySelector('#available')
  if(note)note.innerHTML=icon('phone')+'One phone'+(saved?' · Saved offline':!online?' · Play offline':' · Play together')
}
back.addEventListener('click',async()=>{
  if(checking)return
  checking=true
  network()
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),5000)
  try{
    const reply=await fetch('/healthz',{cache:'no-store',signal:controller.signal})
    if(!reply.ok||!(await reply.json()).ok)throw Error()
    if(direct)location.replace('/')
    else location.reload()
  }catch{
    issue=true
  }finally{
    clearTimeout(timer)
    checking=false
    network()
  }
})
window.addEventListener('offline',network)
window.addEventListener('online',()=>{issue=false;network()})
try{
  const options=JSON.parse(localStorage.getItem('taptrum-device')??'{}')
  document.body.classList.toggle('still',!!options.steady)
  document.body.classList.toggle('contrast',!!options.contrast)
}catch{/* Use system preferences. */}

function home(){
  const hand=loadHand()
  function resume(){
    if(hand?.game==='three')nameThree(hand)
    if(hand?.game==='scene')sceneSprint(hand)
    if(hand?.game==='odd')oddQuestion(hand)
  }
  const game=hand?.game==='three'?'Name Three':hand?.game==='scene'?'Scene Sprint':'Odd Question'
  show(()=>'<section class="menu">'+title('','Pocket games')+
    '<p id="available"></p>'+
    (hand?button('Resume '+game,()=>begin(resume),'resume','play'):'')+
    '<div class="list">'+list.map(item=>
      '<button class="tile" '+command(()=>begin(item.run))+'>'+
      '<img width="144" height="108" alt="" src="/games/256/'+item.cover+'.webp">'+
      '<span><b>'+item.name+'</b><small>'+item.detail+'</small>'+
      '<strong>'+item.players+' players</strong></span>'+icon('chevron')+'</button>').join('')+'</div></section>',
    {escape:()=>{}})
  network()
}
setHome(discard=>{endHand(discard);home()})
home()
if(supported())void savePack().then(ready=>{saved=ready;network()})
