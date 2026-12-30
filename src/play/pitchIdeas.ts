import type {Room} from '../protocol'

// Keep an optional acting cue in sync on the TV and phones without sharing
// any of the secret product. A step of seven visits all 36 before repeating.
const scenes = [
  ['Late-night sales show', 'It’s 2 a.m. and I know why you’re still up.'],
  ['Nature documentary', 'Out here, survival depends on one thing.'],
  ['Breaking news', 'We’re live at the scene of an incredible discovery.'],
  ['Spy briefing', 'Take this. I’ll deny we ever met.'],
  ['Movie trailer', 'This summer, one invention will change everything.'],
  ['Airport announcement', 'Passengers, please take a look under your seat.'],
  ['Weather forecast', 'You’ll want one of these before you head outside.'],
  ['Award acceptance', 'I couldn’t have done it without this.'],
  ['Sports commentary', 'Seconds left on the clock and here comes the secret weapon!'],
  ['Museum tour', 'This is the only one of its kind still in existence.'],
  ['Whispered secret', 'Come closer. I’m only allowed to show you once.'],
  ['Campaign speech', 'If elected, I promise one of these in every home.'],
  ['Fancy restaurant', 'The chef insists you try our house specialty.'],
  ['Courtroom drama', 'Ladies and gentlemen of the jury, I give you exhibit A.'],
  ['Magic show', 'Watch closely. I’ll need a volunteer.'],
  ['Pirate captain', 'We sailed the seven seas to find this treasure.'],
  ['Unboxing video', 'It’s finally here. Let’s see what all the fuss is about.'],
  ['School assembly', 'Starting today, everyone needs to bring one to class.'],
  ['Auctioneer', 'What am I bid for this magnificent specimen?'],
  ['Campfire story', 'They say on a night like this you can still hear it.'],
  ['Workout coach', 'Grab one, take a deep breath and follow my lead.'],
  ['Alien visitor', 'Where I come from, every child is given one of these.'],
  ['Royal decree', 'By order of the crown, this belongs in every castle.'],
  ['Talent show judge', 'I’ve seen a lot of acts. Nothing prepared me for this.'],
  ['Tech launch', 'After ten years in the lab, we’re ready to show the world.'],
  ['Surprise party', 'We all chipped in to get you something special.'],
  ['Tour guide', 'On your left you’ll see our most popular attraction.'],
  ['Late excuse', 'I would have been here on time if it weren’t for this.'],
  ['Future historian', 'People in the 2020s used this every single day.'],
  ['Treasure hunt', 'The next clue is hidden inside this.'],
  ['Product review', 'Five stars. I have just one tiny complaint.'],
  ['Disaster drill', 'Stay calm. We’ve practiced using this before.'],
  ['Lost and found', 'Someone left this on the bus. Can you tell me what it does?'],
  ['First day on the job', 'Rule number one around here is to keep this close.'],
  ['Grandparent’s advice', 'Back in my day we had to make these ourselves.'],
  ['Vacation postcard', 'Wish you were here. Wait until you see what I bought!'],
]

const start=(room:Room)=>parseInt(room.gameInstance?.slice(-5) ?? '0',16)||0
export function pitchIdea(room:Room){
  return scenes[(start(room)+Math.max(0,room.round-1)*7)%scenes.length]
}

// Each listener can jump in as a curious customer. The question is
// independent of the product, so it cannot give away a future choice.
const questions=[
  'Can you show me how it works?',
  'Who would you give this to for their birthday?',
  'What does the warning label say?',
  'Why would I need two?',
  'What happens if I use it upside down?',
  'How do I know it’s working?',
  'Can I try it in the rain?',
  'Who was your very first customer?',
  'Can you show me the wrong way to use it?',
  'What problem does it solve?',
  'Would my cat like it?',
  'What’s the most surprising feature?',
  'How did you get the idea?',
  'What did people use before this?',
  'Why is it shaped like that?',
  'Does it come in a travel size?',
  'What’s the strangest complaint you’ve had?',
  'Where should I keep it?',
  'What’s the secret setting?',
  'What happens when it gets wet?',
  'What would a five-star review say?',
  'Is the deluxe version worth it?',
  'Who should never use this?',
  'What sound does it make?',
  'When would I need this in a hurry?',
  'What do I do if it breaks?',
  'How big is the biggest one you sell?',
  'What should I pack with it?',
  'Do I need a friend to help?',
  'What makes it so expensive?',
  'How would a pirate use it?',
  'Can I leave it outside overnight?',
  'What’s the first step in the instructions?',
  'What would happen if everyone had one?',
  'Can you give me your best sales slogan?',
  'Do I need to wear gloves?',
  'What’s the funniest thing it can do?',
  'Where did you test it?',
  'What’s the most common beginner mistake?',
  'What else can I use it for?',
  'Can you demonstrate it in slow motion?',
  'How long does it take to get the hang of it?',
  'Can I take it on a plane?',
  'What does it look like in action?',
  'Why do people keep buying more?',
  'What’s the one thing I should never try?',
  'How would you explain it to a five-year-old?',
  'What do I get if I order right now?',
]

export function customerQuestion(room:Room){
  const seat=Math.max(0,room.players.findIndex(p=>p.id===room.me))
  return questions[(start(room)+Math.max(0,room.round-1)*13+seat)%questions.length]
}

const filler=/^(a|an|the|of|for|in|to|on|by|at|and|with|that|from|your|you|our|is|it|every|any|into|under|when|who|without|during|across|after|this|as|between|through|before)$/i
export function pitchKeyword(token:string){
  return /[a-z]/i.test(token)&&!filler.test(token)
}
