import type { Game } from './protocol'

// These ranges are recommendations for the standard rules. The actual
// player limits come from shared/games and always take precedence.
export const moods=['Anything','Laughs','Teamwork','Get talking','Think','Compete'] as const
export type Mood=typeof moods[number]
export type Equipment='One phone'|'Sound on'|'Mic & sound'|'Audio optional'|'One per team'
function profile(low:number,high:number,mood:Exclude<Mood,'Anything'>,sample:string,equipment?:Equipment){
  return {low,high,mood,sample,equipment}
}

export const profiles={
  frame:profile(4,8,'Laughs','One player drew a penguin holding flowers. Which title did they get? Invent one that could fool the room.'),
  echo:profile(5,9,'Teamwork','The word is “penguin.” Will someone else also type “tuxedo” and wipe out both clues?'),
  flip:profile(3,8,'Laughs','Your friends say “a bird in a tuxedo” and waddle. What’s on your forehead?','One phone'),
  wake:profile(4,8,'Compete','The ferry could stop at 16 or 18. Do you aim for 15 to catch its wake or race after a friend?'),
  callback:profile(4,8,'Laughs','Describe a raccoon ironing a shirt. Later, mime the ironing so friends can pick the animal.'),
  link:profile(4,8,'Think','Your secret pair is a school and a church. Could “bell” bring the two together?'),
  bid:profile(3,6,'Compete','The middle item could be worth more than both others combined. How many of your ten coins would you risk?'),
  beacon:profile(2,5,'Teamwork','The beam comes in from the left. Turn your mirror so it reaches the next player above you.'),
  bags:profile(3,6,'Teamwork','You need red bags. A teammate needs stripes. Who should take the red striped bag?'),
  parcel:profile(6,10,'Think','Two sorters swear they took different routes. The inspector saw them together. Who’s lying?'),
  bank:profile(2,6,'Compete','A bumper blocks the target. Find a shot that glances off the side rail and stops in the center.'),
  lift:profile(4,9,'Compete','The rooftop has room for one. Will everyone else play it safe this time?'),
  picture:profile(3,6,'Teamwork','“The blue circle is top left. Put the pointy red shape directly below it.” Can everyone follow?'),
  mood:profile(3,6,'Get talking','A surprise birthday party for you. Where would you put the pin between thrilling and terrifying?'),
  quiz:profile(2,10,'Compete','Which planet has a day longer than its year? Mars, Venus, Jupiter or Neptune?'),
  imposter:profile(5,8,'Think','The word is “popcorn.” You hear “cinema,” “butter” and “breakfast.” Who’s bluffing?'),
  draw:profile(3,7,'Laughs','Draw a giraffe in an elevator. How will you fit that neck into your sketch?'),
  identity:profile(3,6,'Think','Am I alive? Did I invent something? Am I the scientist with the famously wild hair?'),
  likely:profile(4,10,'Get talking','Who’s most likely to go on a coffee run and come back with a puppy?'),
  estimate:profile(2,10,'Think','How many dots are there on a pair of standard dice? Add up all twelve faces.'),
  dilemma:profile(3,12,'Get talking','Would you rather speak every human language or understand every animal?'),
  timeline:profile(2,8,'Think','Which came first? Put the first Moon landing, email, text message and web page in order.'),
  readroom:profile(4,10,'Get talking','Have you ever waved back at someone who was waving to the person behind you? Guess how many said yes.'),
  punchline:profile(4,8,'Laughs','Give us the worst possible first line for a wedding speech.'),
  whosaid:profile(4,8,'Get talking','“I once got locked in a museum.” Which friend wrote that?'),
  mime:profile(3,8,'Laughs','Act out trying to put a fitted sheet on a bed. No words allowed.'),
  sync:profile(3,7,'Get talking','Name something you always forget to pack. How many friends also typed “toothbrush”?'),
  describe:profile(3,8,'Laughs','Make them guess “umbrella” without saying “rain,” “wet” or “open.”'),
  relay:profile(4,8,'Laughs','Start with “a frog taking a selfie.” What will it look like after three friends redraw it?'),
  signal:profile(3,6,'Teamwork','Shout “Alex, moon!” as you listen for someone calling your own name.'),
  interval:profile(2,12,'Compete','Close your eyes and lift your finger exactly 5.0 seconds after you press.'),
  recall:profile(1,8,'Think','The tiles light up 5, 2, 8, 1. Can you still tap them in order once the lights go out?'),
  market:profile(2,4,'Teamwork','Your clue rules out the top row. A friend knows the stall is on the left. Where will you meet?'),
  circuit:profile(1,5,'Think','“Lemon” leads to “night,” then “tiger.” Which tile could you play next?'),
  edit:profile(3,7,'Get talking','Keep the place and the person in your story real. Change what happened and try to get away with it.'),
  mix:profile(2,8,'Think','The second mix still has drums and keys. Can you hear what happened to the bass?','Sound on'),
  spotlight:profile(3,8,'Get talking','Would your friend choose a trip to space or a lifetime of free flights?'),
  atlas:profile(2,8,'Compete','Drop your pin on Kyoto. How close can you get without looking it up?'),
  jobs:profile(3,7,'Laughs','Sell the nearest coffee mug as a tiny swimming pool without giving away its new purpose.'),
  press:profile(2,4,'Teamwork','One of you picks the arch. The other sets it to gold and turns it left. Confirm together.','One phone'),
  train:profile(2,5,'Teamwork','The witness remembers a window seat. Which passenger should you inspect next?'),
  table:profile(5,9,'Get talking','You secretly need two guests to sit together. Who can you talk into trading seats?'),
  vault:profile(3,7,'Teamwork','Which animal has three hearts? Trust the friend who picked octopus or back your own answer?'),
  mosaic:profile(1,6,'Teamwork','Find two pieces of the skyline and swap them until the rooftops line up.'),
  museum:profile(4,8,'Laughs','Could that silver gadget really be a Victorian cucumber straightener? Write a label that sells it.'),
  spotted:profile(3,10,'Get talking','Someone asks for the Wi-Fi password. Is that the last square you need?'),
  setlist:profile(3,8,'Laughs','Hum a song with a color in its title. Who recognizes it first?'),
  plot:profile(3,7,'Laughs','Start with a key and a suitcase. Now the room has voted to add a spaceship. Keep going.'),
  buzzer:profile(3,12,'Compete','The host asks “Which country gave us the sauna?” Buzz in and say your answer.','One per team'),
  shelf:profile(2,6,'Teamwork','The shelf is gone. Was the camera to the left or to the right of the apple?'),
  tales:profile(3,7,'Get talking','“I’ve slept in a castle, met a president and broken both arms.” Which one did I invent?'),
  lens:profile(1,6,'Teamwork','Rows of tiny metal teeth fill the screen. Is it a zipper or a grater?'),
  bill:profile(4,8,'Laughs','A lonely lighthouse appears on your poster. Would your crew match it to “Last Light Before Dawn”?'),
  rank:profile(4,8,'Get talking','You’re stranded on an island. Can you convince everyone a mirror outranks a fishing rod?'),
  sky:profile(2,5,'Teamwork','A friend may already have the right symbol. Can you play a low card without covering it?'),
  cross:profile(4,8,'Compete','Your square says “B” and the topic is breakfast. Say “bagel” to claim it.'),
  poll:profile(2,10,'Think','Which breakfast food won the poll? Rank toast, cereal, pancakes and eggs by popularity.'),
  taxi:profile(3,5,'Teamwork','The navigator calls out a stop across town. Can everyone set their controls before the turn?'),
  photo:profile(4,8,'Laughs','Find a photo on your phone that could be the cover of a very dramatic album.'),
  dub:profile(4,8,'Laughs','A door swings open and everyone freezes. What’s the first thing the visitor says?','Audio optional'),
  intro:profile(2,10,'Compete','You recognize the first few notes. Lock in a title now or wait for a longer clip?','Sound on'),
  shop:profile(3,6,'Compete','Take the most expensive item or pass it up to finish a set of three snacks?'),
  brain:profile(4,8,'Teamwork','The answer is “snowman.” Try “carrot” and “scarf.” Which clue will someone else think of too?'),
  receipt:profile(4,8,'Think','What did the first iPhone cost at launch? Invent a believable price, then spot the real one.'),
  potato:profile(3,6,'Compete','Pick the fruit from “mint, peach, rice, carrot” before the potato explodes.'),
  soundbooth:profile(4,8,'Laughs','Can you make the sound of a very small engine trying to start?','Sound on'),
  alibi:profile(4,8,'Think','Your partner said you ordered pizza. What topping did the two of you agree on?'),
  auction:profile(4,8,'Compete','How much would you bid for a box with a mysterious rattle?'),
  story:profile(4,8,'Laughs','The story so far is “Suddenly, the…” Can you slip in your secret word “penguin” without anyone noticing?'),
} satisfies Record<Game,ReturnType<typeof profile>>

export function bestWith(id:Game){
  const {low,high}=profiles[id]
  return low+'–'+high
}
