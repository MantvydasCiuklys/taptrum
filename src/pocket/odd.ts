import {play} from '../sound'
import {questions} from './decks'
import {draw} from './draw'
import {button,command,frame,icon,pauseGame,setup,show,title} from './ui'

export function oddQuestion(){
  const name='Odd Question'
  let players=4
  let odd=0
  let previous=0
  let card:string[]
  let next=1
  let vote=0
  function rules(keepFocus=false){
    function step(change:number){
      return '<button '+command(()=>{players+=change;rules(true)})+' aria-label="'+
        (change>0?'Add player':'Remove player')+'"'+(players+change<3||players+change>12?' disabled':'')+'>'+
        icon(change>0?'plus':'minus')+'</button>'
    }
    show(()=>setup(name,'imposter',
      'Count off clockwise from player 1. One person gets a different question. Keep yours secret and try to spot who got the odd one.',
      '<div class="players">'+step(-1)+'<strong aria-live="polite">'+players+' players</strong>'+step(1)+'</div>',
      start,'Deal questions'),{keepFocus})
  }
  function start(){
    const pair=draw('odd',questions)
    card=Math.random()<.5?pair:pair.slice().reverse()
    const eligible=Array.from({length:players},(_,i)=>i+1).filter(i=>i!==previous)
    odd=eligible[Math.floor(Math.random()*eligible.length)]
    previous=odd
    next=1
    vote=0
    handoff()
  }
  function handoff(){
    const pause=()=>pauseGame(name,handoff)
    show(()=>frame(name,
      title(next+' of '+players,next===1?'Player 1, ready?':'Pass to player '+next,
        'Only player '+next+' should see the next screen.'),button('Show my question',read,'main','lock'),pause,true),
      {escape:pause})
  }
  function read(){
    show(()=>frame(name,
      title('Player '+next+' · Keep this secret',card[Number(next===odd)],'Think of a short answer. Wait for everyone before saying it.'),
      button('Hide question',()=>{if(next===players)discuss();else{next++;handoff()}},'main','lock'),handoff,true),
      {away:handoff,escape:handoff})
  }
  function discuss(){
    const pause=()=>pauseGame(name,discuss)
    show(()=>frame(name,title('Everyone’s ready','Say your answers',
      'Go clockwise from player 1. Give just your answer, without repeating the question. Then point at the odd player together.'),
      button('Record the vote',()=>decide(),'main','arrow'),pause,true),{escape:pause})
  }
  function decide(keepFocus=false){
    show(()=>frame(name,title('Group vote','Who got the odd question?','Choose the player with the most votes. Break ties with a quick revote.')+
      '<div class="seats">'+Array.from({length:players},(_,i)=>
        '<button '+command(()=>{vote=i+1;decide(true)})+' aria-label="Player '+(i+1)+'" aria-pressed="'+(vote===i+1)+'">'+
        (i+1)+'</button>').join('')+'</div>',
      vote?button('Reveal the odd player',reveal,'main','arrow'):'<button disabled class="main">Select a player</button>',
      ()=>pauseGame(name,()=>decide()),true),{keepFocus,escape:discuss})
  }
  function reveal(){
    play(vote===odd?'correct':'reveal')
    show(()=>frame(name,title(vote===odd?'You found them!':'You picked player '+vote+' · They got away',
      'Player '+odd+' was odd')+
      '<div class="qa"><b>Player '+odd+'</b><p>'+card[1]+'</p><b>Everyone else</b><p>'+card[0]+'</p></div>',
      button('Play again',start,'main','again')+button('Change players',()=>rules(),'text')))
  }
  rules()
}
