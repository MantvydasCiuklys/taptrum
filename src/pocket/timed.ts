import {play} from '../sound'
import {acts,styles,triples} from './decks'
import {draw} from './draw'
import {endHand,saveHand,sceneTimes,threeRounds,threeTimes,type SceneHand,type ThreeHand} from './session'
import {button,command,frame,icon,meter,options,pauseGame,runClock,setup,show,title} from './ui'

function cardList(labels:string[],solved:boolean[],change:(i:number)=>void,buzzer=false){
  const rows=labels.map((label,i)=>
    '<button '+command(()=>change(i))+' class="mark'+(solved[i]?' yes':'')+'" aria-pressed="'+solved[i]+'">'+
    '<span>'+(buzzer&&i===labels.length-1?'<small>At the buzzer</small>':'')+label+'</span>'+
    icon(solved[i]?'check':'minus')+'</button>')
  // Keep the card in dispute visible, including after a screen rotation.
  if(buzzer)rows.reverse()
  return '<div class="marks">'+rows.join('')+'</div>'
}

export function nameThree(resume?:ThreeHand){
  const name='Name Three'
  const hand:ThreeHand=resume??{game:'three',speed:0,cards:[],results:[],remaining:0}
  const {cards,results}=hand
  const seen=new Set(cards.map(i=>triples[i]))
  function rules(keepFocus=false){
    show(()=>setup(name,'potato','Say three things that fit each of five cards. Playing together? Pass the phone after each card.',
      options('Time per card',['7 sec','12 sec','No timer'],hand.speed,n=>{hand.speed=n;rules(true)}),
      ()=>{cards.length=results.length=0;seen.clear();start()},'Show first card'),{keepFocus})
  }
  function start(){
    cards.push(triples.indexOf(draw('triples',triples,seen)))
    hand.remaining=threeTimes[hand.speed]
    turn()
  }
  function turn(){
    const ms=hand.remaining
    let remaining=()=>ms
    const pause=()=>{
      const saved=remaining()
      if(ms&&!saved)return mark('time')
      hand.remaining=saved
      saveHand(hand)
      pauseGame(name,turn)
    }
    function mark(state:'yes'|'pass'|'time'){
      if(ms&&!remaining())state='time'
      if(state==='yes')play('correct')
      results.push(state)
      if(cards.length===threeRounds)finish()
      else result()
    }
    saveHand(hand)
    show(()=>frame(name,title('Card '+cards.length+' of '+threeRounds+' · Name three',triples[cards[cards.length-1]])+
      (ms?meter:'<p>Take your time.</p>'),button('Got three',()=>mark('yes'),'main','check')+
      button('Pass',()=>mark('pass'),'secondary'),pause,true),{away:pause,escape:pause})
    if(ms)remaining=runClock(ms,threeTimes[hand.speed],()=>mark('time'))
  }
  function result(keepFocus=false){
    const i=results.length-1
    const got=results[i]==='yes'
    const headline=got?'You got it!':results[i]==='time'?'Time’s up':'Passed'
    const score=results.filter(r=>r==='yes').length
    saveHand(hand)
    show(()=>frame(name,
      title('Card '+cards.length+' of '+threeRounds+' · '+score+' correct',headline,triples[cards[i]])+
      button(got?'Change to pass':'We got three',()=>{results[i]=got?'pass':'yes';result(true)},'text','undo'),
      '<p>Pass the phone if you’re taking turns.</p>'+button('Show next card',start,'main','arrow')),{keepFocus})
  }
  function finish(keepFocus=false){
    endHand()
    const solved=results.map(r=>r==='yes')
    const score=solved.filter(Boolean).length
    show(()=>frame(name,title('Final score',score===threeRounds?'Clean sweep!':score+' out of '+threeRounds,
      'Tap a card to correct the score.')+
      cardList(cards.map(i=>triples[i]),solved,i=>{results[i]=solved[i]?'pass':'yes';finish(true)}),
      button('Play again',()=>rules(),'main','again')),{keepFocus})
  }
  if(!resume)rules()
  else if(results.length===cards.length)result()
  else turn()
}

export function sceneSprint(resume?:SceneHand){
  const name='Scene Sprint'
  const hand:SceneHand=resume??{game:'scene',speed:0,twist:0,cards:[],results:[],remaining:0}
  const {cards,results}=hand
  const performed=new Set(cards.map(c=>acts[c.action]))
  const score=()=>results.filter(Boolean).length
  function rules(keepFocus=false){
    const rule='One player acts without speaking. Everyone else guesses the action.'+
      (hand.twist?' Follow the extra direction. Only the action counts.':' See how many you can get.')
    show(()=>setup(name,'mime',rule,options('Time per turn',['45 sec','60 sec','No timer'],hand.speed,n=>{hand.speed=n;rules(true)})+
      options('Acting style',['Classic','With a twist'],hand.twist,n=>{hand.twist=n;rules(true)}),
      ()=>{cards.length=results.length=0;performed.clear();act(sceneTimes[hand.speed])},'I’m acting · Start'),{keepFocus})
  }
  function act(ms:number){
    // Results act as a cursor. Undo backs up without spending another
    // card or changing the twist, even after a reload.
    if(cards.length===results.length)cards.push({
      action:acts.indexOf(draw('acts',acts,performed)),
      style:hand.twist?styles.indexOf(draw('styles',styles)):-1,
    })
    const card=cards[results.length]
    let left=()=>ms
    function timeout(){
      results.push(false)
      finish(true)
    }
    const pause=()=>{
      const restore=left()
      if(ms&&!restore)return timeout()
      hand.remaining=restore
      saveHand(hand)
      pauseGame(name,()=>act(restore))
    }
    function mark(solved:boolean){
      const time=left()
      if(ms&&!time)return timeout()
      if(solved)play('correct')
      results.push(solved)
      if(results.length>=acts.length)return finish()
      act(time)
    }
    function previous(){
      const time=left()
      if(ms&&!time)return timeout()
      results.pop()
      act(time)
    }
    hand.remaining=ms
    saveHand(hand)
    show(()=>frame(name,
      title(score()+' correct · Act it out',acts[card.action])+
      (hand.twist?'<p class="twist">'+styles[card.style]+'</p>':'')+
      (ms?meter:''),
      '<div class="split">'+button('Pass',()=>mark(false),'secondary')+button('Got it',()=>mark(true),'main','check')+'</div>'+
      '<div class="links">'+(results.length?button('Undo',previous,'text','undo'):'')+button('Finish turn',()=>finish(),'text')+'</div>',
      pause,true),{away:pause,escape:pause})
    if(ms)left=runClock(ms,sceneTimes[hand.speed],timeout)
  }
  function finish(buzzer=false,keepFocus=false){
    endHand()
    const tip=results.length?'Tap a card to correct the score.':'Hand the phone to a new actor.'
    const labels=results.map((_,i)=>acts[cards[i].action])
    show(()=>frame(name,
      title(buzzer?'Time’s up':'Turn complete',score()+' correct',tip)+(results.length?
        cardList(labels,results,i=>{results[i]=!results[i];finish(buzzer,true)},buzzer):''),
      button('Next actor',()=>rules(),'main','swap')),{keepFocus})
  }
  if(resume)act(hand.remaining)
  else rules()
}
