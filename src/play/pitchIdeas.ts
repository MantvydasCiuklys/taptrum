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

export function pitchIdea(room:Room){
  const seed = parseInt(room.gameInstance?.slice(-5) ?? '0',16) || 0
  return scenes[(seed+Math.max(0,room.round-1)*7)%scenes.length]
}

const filler=/^(a|an|the|of|for|in|to|on|by|at|and|with|that|from|your|you|our|is|it|every|any|into|under|when|who|without|during|across|after|this|as|between|through|before)$/i
export function pitchKeyword(token:string){
  return /[a-z]/i.test(token)&&!filler.test(token)
}
