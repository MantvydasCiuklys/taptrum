import type {Room} from '../protocol'

// Each turn uses a different style, even in a five-round game. These are
// optional prompts that work without knowing the word or anyone's role.
const oneWord=['One word only','Give a single word as your clue.']
const twists=[
  [
    ['One-star review','Complain about one tiny detail.'],
    ['Five stars','Give it an absurdly glowing review.'],
    ['Unpopular opinion','Give your most controversial take.'],
    ['Deal breaker','Say what would ruin it for you.'],
    ['Worth the hype?','Tell the room why it’s overrated.'],
    ['Best in class','Give it a very specific award.'],
  ],[
    ['Straight to voicemail','Leave a five-second message about it.'],
    ['Breaking news','Turn your clue into a headline.'],
    ['Weather report','Describe it like tomorrow’s forecast.'],
    ['Movie trailer','Give it a dramatic tagline.'],
    ['Missing poster','Invent a nickname to help us find it.'],
    ['Late-night ad','Sell it to us in one sentence.'],
  ],[
    ['Wrong answers','Say one thing it definitely isn’t.'],
    oneWord,
    ['Three little words','Use exactly three words.'],
    ['Question time','Give your clue as a question.'],
    ['Two opposites','Give two opposite words that both fit.'],
    ['Short and sweet','Only use words of five letters or fewer.'],
  ],[
    ['First impression','Describe how it makes you feel.'],
    ['Soundtrack','Pick a song that goes with it.'],
    ['Picture this','Name a place it makes you think of.'],
    ['Color code','Pick a color and say why.'],
    ['Bad timing','Name the worst moment for it.'],
    ['Party guest','Imagine it arrives at a party. What happens?'],
  ],[
    ['Panic mode','Sound like you just lost it.'],
    ['Big mistake','Apologize for something involving it.'],
    ['The expert','Give a very confident piece of advice.'],
    ['Plot twist','End your clue with a surprise.'],
    ['Whodunit','Give a clue as if you found a crime scene.'],
    ['Great escape','Give an excuse for avoiding it.'],
  ],[
    ['Group chat','Say what you’d text a friend about it.'],
    ['Terms apply','Invent a warning label for it.'],
    ['Wish list','Suggest one ridiculous upgrade.'],
    ['Cover story','Make it part of your alibi.'],
    ['School report','Give it a grade and explain why.'],
    ['Double act','Name something that goes well with it.'],
  ],
]

function hash(value:string){
  let h=0
  for(const char of value)h=Math.imul(h,31)+char.charCodeAt(0)
  h=Math.imul(h^(h>>>16),0x45d9f3b)
  return (h^(h>>>16))>>>0
}

export function clueTwist(room:Room){
  if(room.practice)return oneWord
  const seed=room.gameInstance??room.code
  const style=twists[(hash(seed)+room.round-1)%twists.length]
  return style[hash(seed+'-'+room.round)%style.length]
}

// The server shuffles the speakers every round. Rotate that circle so
// everyone opens once before anyone opens twice with the same group.
// Use the original deal (including offline phones) through the vote.
export function clueOrder(room:Room){
  const ids=room.speakers??[]
  if(room.practice||ids.length<2)return ids
  const stable=ids.slice().sort()
  const first=stable[(hash('first-'+(room.gameInstance??room.code))+room.round-1)%ids.length]
  const index=ids.indexOf(first)
  return [...ids.slice(index),...ids.slice(0,index)]
}

const votes=(n:number)=>n===1?'1 vote':n+' votes'

export function verdict(room:Room){
  const ballot=Object.values(room.answers??{})
  if(!ballot.length)return 'No points awarded.'
  const tally=(id:string)=>ballot.filter(v=>v===id).length
  if(room.accused){
    const name=room.players.find(p=>p.id===room.accused)?.name
    const result=name+' got '+votes(tally(room.accused))
    if(room.stolen===undefined)return result+' and missed the last guess. Insiders win!'
    if(!room.lastGuess)return result+(room.stolen?' and guessed the word!':' and guessed wrong. Insiders win!')
    return result+' and guessed “'+room.lastGuess+'”. '+(room.stolen?'A perfect steal!':'Insiders win!')
  }
  if(room.accomplice){
    const high=Math.max(...room.players.map(p=>tally(p.id)))
    const leaders=room.players.filter(p=>tally(p.id)===high)
    if(leaders.length>1)return 'Tied at '+votes(high)+' each. Both imposters escape.'
    return leaders[0].name+' drew '+votes(high)+'. '+(room.caught?'One catch was enough. Insiders win!':'Both imposters escape.')
  }
  const spy=room.players.find(p=>p.id===room.imposter)
  if(!spy)return ''
  const hits=tally(spy.id)
  const others=room.players.filter(p=>p!==spy).map(p=>({name:p.name,count:tally(p.id)}))
    .sort((a,b)=>b.count-a.count)
  const runner=others[0]
  if(!runner)return ''
  if(room.caught)return ballot.length===1?'One vote was enough to catch '+spy.name+'.':
    hits+' of '+votes(ballot.length)+' went to '+spy.name+'. Caught by '+votes(hits-runner.count)+'!'
  if(hits===runner.count)return 'Tied at '+votes(hits)+' each. '+spy.name+' slips away.'
  if(!hits)return (room.closeWords?'Under the radar! ':'Perfect bluff! ')+'Nobody voted for '+spy.name+'.'
  if(runner.count===others[1]?.count)return 'The top suspects tied at '+votes(runner.count)+' each. '+spy.name+' drew '+votes(hits)+'.'
  return runner.name+' drew '+votes(runner.count)+'. That’s '+(runner.count-hits)+' more than '+spy.name+'.'
}
