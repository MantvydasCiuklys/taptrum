const silent=[
  'Move like a wind-up toy',
  'Pretend the floor is sticky',
  'Act like a silent film star',
  'Everything weighs a ton',
  'Try not to wake a baby',
  'Freeze between moves',
  'Fight an invisible wind',
  'Pretend you’re underwater',
  'Act like royalty',
  'Move in slow motion',
  'You’re secretly a spy',
  'Everything is tiny',
  'Act like you’re on the moon',
  'Pretend you’re melting',
  'You’re very proud of this',
  'Move like a puppet',
  'Keep a poker face',
  'Make every gesture huge',
  'Pretend you’re being filmed',
  'Act like you’ve never tried it',
  'Strike a pose after each move',
  'Repeat every move twice',
  'Act like it’s a competition',
  'Pretend it’s freezing cold',
  'Everything is made of jelly',
  'Move like a sleepy cat',
  'Keep one hand on your head',
  'Act like you’re on a trampoline',
  'Pretend you’re wearing mittens',
  'You’re late for a flight',
  'Act like a curious toddler',
  'Pretend the ceiling is low',
  'You have no elbows',
  'Smile through every disaster',
  'Move like a silent ninja',
  'Pretend you’re on a boat',
  'Act like you’re in a hurry',
  'Move like a ballet dancer',
  'You’ve just seen a ghost',
  'Everything is slippery',
  'Act like the floor is hot',
  'You’re wearing a giant hat',
  'Act like you’re in a tiny box',
  'Count down on your fingers',
  'Act like a bored teenager',
  'Mime with just your hands',
  'Blink in surprise at every step',
  'End each move with a bow',
]

const spoken=[
  'Give a breaking news report',
  'Pitch it like a luxury product',
  'Sound like a sleepy robot',
  'Only ask questions',
  'Narrate a nature documentary',
  'Make it sound top secret',
  'Talk like a game show host',
  'Use a movie trailer voice',
  'Give a very serious lecture',
  'Try to sound unimpressed',
  'Give clues in threes',
  'Tell it like a ghost story',
  'Use a sports announcer voice',
  'Sound like a proud inventor',
  'Speak like a pirate',
  'Pause for dramatic effect',
  'Talk like a tour guide',
  'Pretend you’re on a cooking show',
  'Make it sound suspicious',
  'Sing your clues',
  'Explain it to an alien',
  'Deliver a royal proclamation',
  'Sound like you just won a prize',
  'Use a different voice per clue',
  'Give clues like a referee',
  'Tell it like a bedtime story',
  'You’re on a shopping channel',
  'Speak like a nervous spy',
  'Pretend you’re on a bad call',
  'Sound like a train announcer',
  'You’re giving a wedding toast',
  'Describe it as a superhero',
  'Make it sound delicious',
  'Start every clue with “Imagine”',
  'Make a customer complaint',
  'Sound like an excited kid',
  'Give a dramatic weather report',
  'Deliver a villain’s monologue',
  'Sell it like a used car',
  'Make it sound dangerous',
  'Give a coach’s pep talk',
  'Be a poet for one card',
  'Give clues in a stage whisper',
  'Introduce it like a new pet',
  'Name things it reminds you of',
  'Explain why it’s overrated',
  'Pretend you’re in a job interview',
  'Sound like a worried parent',
]

// Keep the current shuffle through a reload and avoid recent styles on
// the next turn. No player names or private prompts go into storage.
export function dealTwists(talk:boolean,practice=false,turn?:string){
  const cards=talk?spoken:silent
  const key=talk?'taptrum-describe-twists':'taptrum-mime-twists'
  let enabled=false
  let recent:number[]=[]
  let order:number[]=[]
  const isIndex=(n:unknown):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<cards.length
  if(!practice)try{
    const saved=JSON.parse(sessionStorage.getItem(key)??'null')
    enabled=saved?.enabled===true
    if(Array.isArray(saved?.recent))recent=saved.recent.filter(isIndex).slice(-24)
    if(turn&&saved?.turn===turn&&Array.isArray(saved.order)&&saved.order.length===cards.length&&
      saved.order.every(isIndex)&&new Set(saved.order).size===cards.length)order=saved.order
  }catch{/* The switch still works with storage disabled. */}
  if(!order.length){
    const ids=cards.map((_,i)=>i)
    for(let i=ids.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[ids[i],ids[j]]=[ids[j],ids[i]]
    }
    order=[...ids.filter(i=>!recent.includes(i)),...ids.filter(i=>recent.includes(i))]
  }
  function save(on:boolean,cue:string){
    if(practice||!on&&!enabled)return
    enabled=on
    const index=cards.indexOf(cue)
    if(on)recent=[...recent.filter(i=>i!==index),index].slice(-24)
    try{sessionStorage.setItem(key,JSON.stringify({enabled,recent,turn,order}))}catch{/* Keep playing in this turn. */}
  }
  return {enabled,order:order.map(i=>cards[i]),save}
}
