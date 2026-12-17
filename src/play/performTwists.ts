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
]

// One private shuffle per performer, independent of the shared prompt deck.
export function dealTwists(talk:boolean){
  const cards=(talk?spoken:silent).slice()
  for(let i=cards.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[cards[i],cards[j]]=[cards[j],cards[i]]
  }
  return cards
}
