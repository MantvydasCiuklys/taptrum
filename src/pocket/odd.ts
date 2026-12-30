import {play} from '../sound'
import {questions} from './decks'
import {draw} from './draw'
import {endHand,saveHand,type OddHand} from './session'
import {button,command,frame,icon,pauseGame,setup,show,title} from './ui'

// Favour players who have not been odd lately. Nobody gets an alibi,
// including the previous odd player.
function chooseOdd(players:number,recent:number[]){
  const tickets=Array.from({length:players},(_,i)=>[1,3,6][recent.indexOf(i+1)]??8)
  let roll=Math.random()*tickets.reduce((a,b)=>a+b,0)
  for(let i=0;i<tickets.length;i++){
    roll-=tickets[i]
    if(roll<0)return i+1
  }
  return players
}

export function oddQuestion(resume?:OddHand){
  const name='Odd Question'
  const hand:OddHand=resume??{game:'odd',players:4,card:0,reverse:false,next:1,first:0,recent:[],vote:0,step:'pass'}
  function rules(keepFocus=false){
    function step(change:number){
      return '<button '+command(()=>{hand.players+=change;hand.recent=[];hand.first=0;rules(true)})+' aria-label="'+
        (change>0?'Add player':'Remove player')+'"'+(hand.players+change<3||hand.players+change>12?' disabled':'')+'>'+
        icon(change>0?'plus':'minus')+'</button>'
    }
    show(()=>setup(name,'imposter',
      'Count off clockwise from player 1. One person gets a different question. Keep yours secret and try to spot who got the odd one.',
      '<div class="players">'+step(-1)+'<strong aria-live="polite">'+hand.players+' players</strong>'+step(1)+'</div>',
      start,'Deal questions'),{keepFocus})
  }
  function start(){
    hand.card=questions.indexOf(draw('odd',questions))
    hand.reverse=Math.random()<.5
    hand.recent=[chooseOdd(hand.players,hand.recent),...hand.recent.slice(0,2)]
    hand.first=hand.first?hand.first%hand.players+1:Math.floor(Math.random()*hand.players)+1
    hand.next=1
    hand.vote=0
    handoff()
  }
  function question(odd:boolean){
    return questions[hand.card][Number(odd!==hand.reverse)]
  }
  function handoff(){
    const {next,players}=hand
    const pause=()=>pauseGame(name,handoff)
    hand.step='pass'
    saveHand(hand)
    show(()=>frame(name,
      title(next+' of '+players,next===1?'Player 1, ready?':'Pass to player '+next,
        'Only player '+next+' should see the next screen.'),button('Show my question',read,'main','lock'),pause,true),
      {escape:pause})
  }
  function read(){
    if(document.hidden)return
    show(()=>frame(name,
      title('Player '+hand.next+' · Keep this secret',question(hand.next===hand.recent[0]),'Think of a short answer. Wait for everyone before saying it.'),
      button('Hide question',()=>{if(hand.next===hand.players)discuss();else{hand.next++;handoff()}},'main','lock'),
      ()=>pauseGame(name,handoff),true),{away:handoff,escape:handoff,private:true})
  }
  function discuss(){
    const pause=()=>pauseGame(name,discuss)
    hand.step='discuss'
    saveHand(hand)
    show(()=>frame(name,title('Player '+hand.first+' starts','Say your answers',
      'Go clockwise. Give just your answer, without repeating the question. Then point at the odd player together.'),
      button('Record the vote',()=>decide(),'main','arrow'),pause,true),{escape:pause})
  }
  function decide(keepFocus=false){
    hand.step='vote'
    saveHand(hand)
    show(()=>frame(name,title('Group vote','Who got the odd question?','Choose the player with the most votes. Break ties with a quick revote.')+
      '<div class="seats">'+Array.from({length:hand.players},(_,i)=>
        '<button '+command(()=>{hand.vote=i+1;decide(true)})+' aria-label="Player '+(i+1)+'" aria-pressed="'+(hand.vote===i+1)+'">'+
        (i+1)+'</button>').join('')+'</div>',
      hand.vote?button('Reveal the odd player',reveal,'main','arrow'):'<button disabled class="main">Select a player</button>',
      ()=>pauseGame(name,()=>decide()),true),{keepFocus,escape:discuss})
  }
  function reveal(){
    endHand()
    const odd=hand.recent[0]
    play(hand.vote===odd?'correct':'reveal')
    show(()=>frame(name,title(hand.vote===odd?'You found them!':'You picked player '+hand.vote+' · They got away',
      'Player '+odd+' was odd')+
      '<div class="qa"><b>Player '+odd+'</b><p>'+question(true)+'</p><b>Everyone else</b><p>'+question(false)+'</p></div>',
      button('Play again',start,'main','again')+button('Change players',()=>rules(),'text')))
  }
  if(!resume)rules()
  else if(hand.step==='discuss')discuss()
  else if(hand.step==='vote')decide()
  else handoff()
}
