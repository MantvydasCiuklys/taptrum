import {play} from '../sound'
import {acts,styles,triples} from './decks'
import {draw} from './draw'
import {button,command,frame,icon,meter,options,pauseGame,runClock,setup,show,title} from './ui'

export function nameThree(){
  const name='Name Three'
  const total=5
  const seen=new Set<string>()
  let speed=0
  const times=[7000,12000,0]
  let round=0
  let score=0
  let prompt=''
  function rules(keepFocus=false){
    show(()=>setup(name,'potato','Say three things that fit the card. Pass the phone on after each turn. How many of five can you get together?',
      options('Time per card',['7 sec','12 sec','No timer'],speed,n=>{speed=n;rules(true)}),
      ()=>{round=score=0;seen.clear();start()},'Show first card'),{keepFocus})
  }
  function start(){
    round++
    prompt=draw('triples',triples,seen)
    turn(times[speed])
  }
  function turn(ms:number){
    let remaining=()=>ms
    const pause=()=>{
      const saved=remaining()
      if(times[speed]&&!saved)return result('time')
      pauseGame(name,()=>turn(saved))
    }
    show(()=>frame(name,title('Card '+round+' of '+total+' · Name three',prompt)+
      (ms?meter:'<p>Take your time.</p>'),button('Got three',()=>result('yes'),'main','check')+
      button('Pass',()=>result('pass'),'secondary'),pause,true),{away:pause,escape:pause})
    if(ms)remaining=runClock(ms,times[speed],()=>result('time'))
  }
  function result(state:'yes'|'pass'|'time'){
    const got=state==='yes'
    if(got)play('correct')
    const newScore=score+(got?1:0)
    const last=round===total
    const headline=got?'You got it!':state==='time'?'Time’s up':'Passed'
    show(()=>frame(name,
      title((last?'Final score':'Card '+round+' of '+total)+' · '+newScore+' / '+(last?total:round),
        last?(newScore===total?'Clean sweep!':newScore+' out of '+total):headline,
        (last?headline+' · ':'')+prompt)+
      button(got?'Change to pass':'We got three',()=>result(got?'pass':'yes'),'text','undo'),
      (last?button('Play again',()=>rules(),'main','again'):
        '<p>Pass the phone to the next player.</p>'+button('Show next card',()=>{score=newScore;start()},'main','arrow'))))
  }
  rules()
}

type Card={action:string;style:string}
type Mark={card:Card;solved:boolean}
export function sceneSprint(){
  const name='Scene Sprint'
  let speed=0
  let twist=0
  let marks:Mark[]=[]
  const times=[45000,60000,0]
  const pending:Card[]=[]
  const performed=new Set<string>()
  const score=()=>marks.filter(item=>item.solved).length
  function rules(keepFocus=false){
    const rule='One player acts without speaking. Everyone else guesses the action.'+
      (twist?' Follow the extra direction. Only the action counts.':' See how many you can get.')
    show(()=>setup(name,'mime',rule,options('Time per turn',['45 sec','60 sec','No timer'],speed,n=>{speed=n;rules(true)})+
      options('Acting style',['Classic','With a twist'],twist,n=>{twist=n;rules(true)}),
      ()=>{marks=[];pending.length=0;performed.clear();deal(times[speed])},'I’m acting · Start'),{keepFocus})
  }
  function deal(ms:number){
    const card=pending.pop()??{action:draw('acts',acts,performed),style:twist?draw('styles',styles):''}
    act(card,ms)
  }
  function act(card:Card,ms:number){
    let left=()=>ms
    const pause=()=>{
      const restore=left()
      if(times[speed]&&!restore)return finish()
      pauseGame(name,()=>act(card,restore))
    }
    function mark(solved:boolean){
      const time=left()
      if(times[speed]&&!time)return finish()
      if(solved)play('correct')
      marks.push({card,solved})
      if(marks.length>=acts.length)return finish()
      deal(time)
    }
    function previous(){
      const time=left()
      if(times[speed]&&!time)return finish()
      const last=marks.pop()
      if(!last)return
      pending.push(card)
      act(last.card,time)
    }
    show(()=>frame(name,
      title(score()+' correct · Act it out',card.action)+
      (card.style?'<p class="twist">'+card.style+'</p>':'')+
      (ms?meter:''),
      '<div class="split">'+button('Pass',()=>mark(false),'secondary')+button('Got it',()=>mark(true),'main','check')+'</div>'+
      '<div class="links">'+(marks.length?button('Undo',previous,'text','undo'):'')+button('Finish turn',finish,'text')+'</div>',
      pause,true),{away:pause,escape:pause})
    if(ms)left=runClock(ms,times[speed],finish)
  }
  function finish(keepFocus=false){
    const tip=marks.length?'Tap a card to correct the score.':'Hand the phone to a new actor.'
    show(()=>frame(name,
      title('Turn complete',score()+' correct',tip)+(marks.length?'<div class="marks">'+marks.map(m=>
        '<button '+command(()=>{m.solved=!m.solved;finish(true)})+' class="mark'+(m.solved?' yes':'')+'" aria-pressed="'+m.solved+'">'+m.card.action+icon(m.solved?'check':'minus')+'</button>').join('')+'</div>':''),
      button('Next actor',()=>rules(),'main','swap')),{keepFocus})
  }
  rules()
}
