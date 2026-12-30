import {useId,useState} from 'react'
import {Lightbulb, Shuffle} from 'lucide-react'

// These are private nudges, never prefilled facts. Only their positions are
// remembered on this device. No drafts, player names or room codes are used.
const ideas=[
  'What do you always pack, even for one night?',
  'What snack do you eat in a very specific way?',
  'Which tiny skill took you forever to learn?',
  'What did you once collect?',
  'Which movie can you quote from memory?',
  'What’s the oddest thing you’ve won?',
  'What have you fixed with tape?',
  'Which smell brings back a good memory?',
  'What would you choose for breakfast every day?',
  'What did you teach yourself from a video?',
  'What have you made from an empty box?',
  'What song do you know by heart?',
  'Which animal have you met up close?',
  'What can you draw without looking?',
  'Which item do you own in several colors?',
  'When has a wrong turn led somewhere great?',
  'What did you once believe about the Moon?',
  'What’s the longest you’ve waited in a line?',
  'What small thing do you always keep?',
  'What’s the best costume you’ve worn?',
  'Which food did you learn to love?',
  'What sound can you imitate?',
  'What have you seen from a train window?',
  'What’s the funniest typo you’ve made?',
  'What do you always order if it’s on the menu?',
  'Which sport have you tried just once?',
  'What has made you laugh at the wrong time?',
  'What’s the first thing you learned to cook?',
  'What have you carried home as a souvenir?',
  'What’s a habit you picked up from a friend?',
  'What’s the best view you’ve woken up to?',
  'Which ordinary task feels like a competition?',
  'What’s your most unusual pizza topping?',
  'What small contest could you win right now?',
  'Which game did you invent as a kid?',
  'What have you stayed up late to finish?',
  'Which instrument have you tried to play?',
  'What’s the oddest gift you’ve ever made?',
  'What do you sing when no one is listening?',
  'What did you give a nickname to?',
  'What’s one game you’re secretly good at?',
  'Which book have you read more than once?',
  'What have you built with your own hands?',
  'What’s something you’ve grown from a seed?',
  'Which dance move can you still do?',
  'What do you always forget when packing?',
  'Which two foods do you like to mix?',
  'What’s the oldest thing on your desk?',
  'What have you done in front of an audience?',
  'What’s your favorite way to spend a rainy day?',
  'What’s the tiniest thing you’ve ever lost?',
  'What’s a trick you’ve taught an animal?',
  'Which word did you use to say wrong?',
  'What’s the most surprising place you’ve napped?',
  'What’s a job you wanted when you were little?',
  'What’s the strangest thing you’ve painted?',
  'What do you do before a big game?',
  'Which movie have you seen the most times?',
  'What’s the best thing you’ve bought for a coin?',
  'What’s your favorite shortcut in the kitchen?',
  'What’s a rule you’ve made up for a game?',
  'What’s the best surprise you’ve planned?',
  'What would surprise people about your music taste?',
  'What’s the most unusual ride you’ve been on?',
  'What’s something you can do with either hand?',
  'What’s a trend you tried before it caught on?',
  'What’s the first thing you do on a day off?',
  'What mistake turned into a fun story?',
  'What have you spotted in the sky at night?',
  'What’s a silly thing you’re very proud of?',
  'What task do you have a playlist for?',
  'What’s something ordinary you find fascinating?',
]
const key='taptrum-fact-ideas'
let memory:number[]=[]
let saveLocally=true
function nextIdea(){
  let seen=memory
  if(saveLocally)try{
    const saved:unknown=JSON.parse(localStorage.getItem(key)??'null')
    if(Array.isArray(saved))seen=saved.slice(-ideas.length).filter(i=>Number.isInteger(i)&&!!ideas[i])
  }catch{saveLocally=false}
  const ids=ideas.map((_,i)=>i)
  let available=ids.filter(i=>!seen.includes(i))
  if(!available.length){
    available=ids.filter(i=>!seen.slice(-6).includes(i))
    seen=[]
  }
  const picked=available[Math.floor(Math.random()*available.length)]
  memory=[...seen,picked]
  // Reading can succeed while writing fails on a full device. Use the
  // latest in-memory deck instead of rolling back to the same saved draw.
  if(saveLocally)try{localStorage.setItem(key,JSON.stringify(memory))}catch{saveLocally=false}
  return ideas[picked]
}

export default function FactIdea(){
  const description=useId()
  const [idea,show]=useState('')
  return <button className="fact-idea" type="button" onClick={()=>show(nextIdea())}
    aria-label={idea?'Get another fact idea':'Get a fact idea'} aria-describedby={description}>
    <Lightbulb aria-hidden="true"/>
    <span id={description} aria-live="polite">{idea||'Need an idea? Only you can see it.'}</span>
    <Shuffle aria-hidden="true"/>
  </button>
}
