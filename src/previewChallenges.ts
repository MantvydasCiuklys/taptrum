import type {Game} from './protocol'
import type {LaunchOptions} from './discovery'
import {profiles} from './gameProfiles'

// Illustrative challenges, independent of the live draw pile. Opening
// a category preview never spends a card or shows a future answer.
const trivia:Record<string,string>={
  Airports:'Which city would you land in if your luggage tag said HND?',
  Albums:'Which band put a prism and a beam of light on a famous album cover?',
  Animals:'Which mammal can fly under its own power?',
  Bands:'Which British band started out as the Quarrymen?',
  Books:'Who wrote a science fiction novel about a trip to the center of the Earth?',
  'Born the same year':'Who was born in the same year as Albert Einstein, Leon Trotsky or Charlie Chaplin?',
  Capitals:'Which national capital sits on both banks of the Danube and was once two cities?',
  'Chart hits':'Which band performed at the opening of Live Aid in London?',
  Chemistry:'What’s the only metal that’s liquid at a room temperature of 20 °C?',
  'Country outlines':'Which island country in the Mediterranean is shaped like a pan with a long handle pointing northeast?',
  Flags:'Which Caribbean flag has a black trident on a gold stripe between bands of blue?',
  Culture:'Which country gives the UK a Christmas tree for Trafalgar Square each year?',
  Directors:'Who directed both a blockbuster about a luxury liner and a documentary about its wreck?',
  Dogs:'Which spotted dog breed gets its name from a region of Croatia?',
  'Everyday objects':'What’s the small plastic tip at the end of a shoelace called?',
  Family:'What do you call a baby kangaroo?',
  'Famous people':'Which physicist turned down an offer to become president of Israel?',
  Food:'Which nut is the base of traditional marzipan?',
  Football:'Which nation hosted and won the first men’s World Cup?',
  'Formula 1':'Which Grand Prix takes drivers through a tunnel along the Mediterranean coast?',
  'General knowledge':'Which is longer, a nautical mile or a land mile?',
  History:'Which city was buried by the eruption of Mount Vesuvius in 79 CE?',
  'Human body':'Which bone is the longest in your body?',
  'Internet domains':'Which island nation owns the .tv domain?',
  Islands:'Which island is home to wild lemurs?',
  Jobs:'What does a professional farrier look after?',
  Landmarks:'In which city can you climb the Spanish Steps?',
  Language:'Which language gave English the word “karaoke”?',
  Literature:'Who wrote about a traveler stranded among people only six inches tall?',
  'Mountains & lakes':'Which mountain’s summit is farthest from the center of Earth?',
  Movies:'What was the first feature film made entirely with computer animation?',
  Music:'Which instrument has 88 keys in its standard modern form?',
  NBA:'Which team drafted Kobe Bryant before trading him to Los Angeles?',
  Nature:'Which animal builds dams that can change the course of a river?',
  'Nobel Prizes':'Who was the first person to win two Nobel Prizes?',
  'Odd but true':'Which animal leaves cube-shaped droppings?',
  Olympics:'Which city hosted the first modern Olympic Games?',
  Oscars:'Which silent film won the first Oscar for best picture?',
  'Plants & materials':'What plant is the source of natural cork?',
  Puzzles:'If five machines make five toys in five minutes, how long do ten machines take to make ten?',
  Science:'Which planet has a day longer than its year?',
  Screen:'What does the “I” in CGI stand for?',
  Sport:'In which sport can you score an eagle, a birdie and an albatross?',
  'TV shows':'Which country first broadcast the singing contest Eurovision as host?',
  'US cities':'Which US city built its first subway station in 1897?',
  'Video games':'What does the “P” in NPC stand for?',
  Vocabulary:'What word describes a lucky discovery made by accident?',
  'Word meanings':'What does “petrichor” describe?',
  World:'Which country has the longest coastline in the world?',
  'World cities':'Which city straddles both Europe and Asia?',
  'World food':'Which country is the birthplace of the banh mi sandwich?',
  'World travel':'You’ve arrived in the land of the rising sun. Which country are you visiting?',
}
const easierNBA='How many points is a successful free throw worth?'
const mediumNBA='Which NBA team plays its home games at Madison Square Garden?'

const clues:Partial<Record<Game,Record<string,string>>>={
  potato:{
    Kitchen:'Tap the pasta before time runs out. Pancetta, pesto, penne or prosciutto?',
    Nature:'Tap the mammal to pass the potato. Shark, dolphin, penguin or crab?',
    Geography:'Which city is a capital? Milan, Hamburg, Vilnius or Porto?',
    'Games & music':'Pick the instrument. Tuba, tenor, chorus or rhythm?',
    'Everyday things':'Find the tool in time. Wrench, belt, button or zipper?',
    'Words & numbers':'Quick, tap the even number. 25, 13, 46 or 31?',
  },
  auction:{
    'Real auctions':'A rare gold coin is up for grabs. Your private estimate starts at $12 million. How high will you go?',
    'Mystery boxes':'A long tube says “Keep dry.” Your estimate is 7 to 12 coins. Will you raise a bid of 9?',
  },
  receipt:{
    'Fine art':'What would someone pay for a photograph of a river? Plant a believable price.',
    'Collector sales':'A 1913 nickel turns up at auction. Invent a price that fools the table.',
    'Tech launches':'What did a new iPhone cost at launch in 2007? Hide the real price among your bluffs.',
    'Web addresses':'Someone bought a one-word web address. How many zeros will you put in the price?',
    'Sports cards':'A vintage baseball card sells at auction. Which price is real and which ones did your friends invent?',
    'Rare finds':'A rare collectible changes hands. Can you spot the actual price among your friends’ bluffs?',
  },
  brain:{
    'Wild things':'tiger','Wings & waves':'dolphin','Snack break':'pretzel','Sweet tooth':'cupcake',
    'At home':'pillow','In your bag':'wallet','Out & about':'museum','On the move':'submarine',
    'Dress up':'scarf','Great outdoors':'waterfall','After hours':'disco','Tall tales':'dragon',
  },
  flip:{
    Animals:'“I’m a bird in a tuxedo. I swim but I can’t fly.” What am I?',
    Actions:'“You need a needle and thread. You’re fixing a shirt.” What action is on your forehead?',
    Celebrities:'“She has a record number of Grand Slam tennis titles in the Open Era.” Who is it?',
    Movies:'“A huge ship, an iceberg and a very small piece of floating wood.” Name the film.',
    Objects:'“It has teeth and it keeps your jacket closed.” What’s the object?',
    Sports:'“There’s a net and a tiny feathered shuttle.” Which sport do they mean?',
    'Voices & accents':'Imitate a sports commentator calling the closest finish in history. Can your friend guess the voice?',
    Fantasy:'“I have three heads, breathe fire and guard a pile of gold.” What creature am I?',
    'Food & drink':'“It’s two cookies with a frozen filling.” What treat is on your forehead?',
    'Games & toys':'“Three in a row wins. You make your move with a cross or a circle.” Name the game.',
    Jobs:'“I wear a white suit and collect honey.” What’s my job?',
    'Music & dance':'“Slide backwards, one foot at a time. It looks like you’re floating.” Name the move.',
    'Perfect pairs':'“Two shakers, often beside each other on a table.” Name both.',
    Places:'“You whisper, borrow books and bring them back.” Where are you?',
    Sayings:'“You tell an actor this for good luck, even though it sounds painful.” Name the saying.',
    'World tour':'“They built me to tell time. I’m in London beside a river.” Which landmark is it?',
  },
  mime:{
    'Animal moves':'a walrus sneezing into its whiskers','At home':'folding a blanket in a tiny room',
    'Awkward moments':'picking up the wrong suitcase','Getting ready':'losing a sock inside a boot',
    'Great outdoors':'trying to open a tent in a storm','In the kitchen':'catching a falling pizza',
    'Make-believe':'a dragon learning to whistle','On the job':'a photographer posing a row of cats',
    'On the move':'riding a bike with a wobbly wheel',Playtime:'keeping a kite away from a tree',
    Sports:'playing tennis with a frying pan','Stage & screen':'singing through a surprise sneeze',
    'Winter holidays':'trying to wrap a bicycle',
  },
  describe:{
    Animals:'Describe “pufferfish” without “spikes”, “water” or “puff”.',
    'Around town':'Describe “bakery window” without “bread”, “glass” or “pastry”.',
    'At home':'Describe “dining table” without “eat”, “chairs” or “kitchen”.',
    'Body & style':'Describe “cap” without “hat”, “head” or “baseball”.',
    Fantasy:'Describe “enchanted sword” without “magic”, “blade” or “knight”.',
    'Food & drink':'Describe “banana split” without “fruit”, “ice cream” or “dessert”.',
    'Jobs & people':'Describe “dog walker” without “leash”, “pet” or “park”.',
    Nature:'Describe “riverbank” without “water”, “shore” or “edge”.',
    'School & tech':'Describe “charging cable” without “phone”, “plug” or “power”.',
    Showtime:'Describe “movie poster” without “film”, “cinema” or “wall”.',
    'Social life':'Describe “farewell party” without “goodbye”, “friends” or “leaving”.',
    'Sports & games':'Describe “parkour” without “jump”, “wall” or “run”.',
    Travel:'Describe “train conductor” without “tracks”, “tickets” or “station”.',
    'Winter holidays':'Describe “snow fort” without “build”, “winter” or “cold”.',
  },
  relay:{
    'Animal antics':'a zebra trying to wash off its stripes','Food on the loose':'a lime chasing a lemon',
    'Little disasters':'a pretzel stuck in a steering wheel','Living objects':'a sofa riding an elevator',
    'Party tricks':'a clown juggling alarm clocks','Pet mischief':'a kitten driving a tractor',
    'Space & magic':'a moon wizard eating popcorn',Underwater:'a crab on the dance floor',
    'Weather & plants':'a sunflower in a raincoat','Wild rides':'a motorcycle with donut wheels',
    'Wings & bugs':'a parrot singing to a bee',
  },
  draw:{
    Animals:'A flamingo on roller skates','Art & music':'An orchestra conductor','At home':'A mountain of laundry',
    'Body & style':'A spectacular mustache','Food & drink':'A melting ice cream cone',Junior:'A smiling sun',
    Nature:'A volcano erupting','Out & about':'A runaway shopping cart','People & fantasy':'A wizard in slippers',
    'Silly scenes':'An astronaut walking a dog','Sports & toys':'A rocking horse','Tools & tech':'A robot vacuum',
    'Magic & mystery':'A ghost in a suit of armor','School days':'A pencil case',
    'Wheels & wings':'A hot dog truck','Time to party':'A cone-shaped party hat','Quick moves':'A handshake',
  },
  identity:{
    Animals:'Am I a bird? Can I fly? Do I live in Antarctica?',
    'Bands & Duos':'Did we form in Liverpool? Did we play our final concert on a rooftop?',
    Celebrities:'Did I first become famous on a talk show? Did I start a book club?',
    'Film Directors':'Did I direct a movie about a shark? Did I also direct one about dinosaurs?',
    Folklore:'Do I steal from the rich? Am I skilled with a bow?',
    Football:'Did I captain Argentina? Did I win the 2022 World Cup?',
    'Historical Figures':'Was I a ruler of ancient Egypt? Did I meet Julius Caesar?',
    Jobs:'Do I wear a uniform? Do I work at 35,000 feet?',
    Literature:'Did I write about a scientist and a creature? Was I still a teenager when I started?',
    'Movie Celebrities':'Have I won an Oscar? Have I also played a castaway with a volleyball?',
    Music:'Did I write symphonies? Did I keep composing after I lost my hearing?',
    Myths:'Am I a Greek god? Do I carry a trident?',
    NBA:'Did I play in Chicago? Did I win six championships?',
    Olympians:'Am I a sprinter? Am I from Jamaica?',
    'Scientists & Inventors':'Did I study radioactivity? Did I win Nobel Prizes in two different fields?',
    Sports:'Do I play on a court? Is my sister also a tennis champion?',
    'TV Stars':'Do I present documentaries? Have I spent decades filming wildlife?',
    'Writers & Artists':'Did I paint sunflowers? Did I live in the south of France?',
  },
  atlas:{Africa:'Nairobi',Asia:'Kyoto',Europe:'Vilnius','North America':'Montreal',Oceania:'Auckland','South America':'Lima'},
  spotted:{
    'At a party':'Someone asks for the Wi-Fi password. Is that the last square you need?',
    'At dinner':'Someone asks for more napkins. Can you mark that square?',
    'Family visit':'A relative starts telling a story about you as a baby. Does that make three in a row?',
    'Game night':'Someone asks for a rematch. Who gets to mark their card?',
  },
  mood:{
    'At work':'A meeting gets canceled just as you’re about to join.',
    Celebrations:'Your birthday cake arrives with your name misspelled.',
    'Everyday chaos':'The elevator stops at every floor on your way down.',
    'Food & drink':'Your friend puts hot sauce in their coffee.',
    Friends:'Your friend invites a surprise guest to dinner.',
    'Hot takes':'Someone suggests skipping the movie trailers.',
    Travel:'Your flight is overbooked but the airline offers a free night away.',
    'What if?':'You can hear every dog’s thoughts for one day.',
  },
  setlist:{
    Connections:'Name a song that reminds you of a school friend.',
    Life:'Hum a song you would play on the first day of a road trip.',
    Sound:'Name a song with a guitar solo you can hum.',
    'Titles & words':'Hum a song with a color in its title.',
  },
  tales:{
    Experiences:'Tell three tales about trips you’ve taken. Make one adventure up.',
    Favorites:'Name three favorite snacks. Can your friends spot the one you secretly dislike?',
    'First times':'Describe three first attempts at a new hobby. Invent one spectacular failure.',
    'Food stories':'Name three odd pizza toppings you’ve tried. Which one never made it to your plate?',
    'Growing up':'Tell us about three hobbies you had growing up. Invent one.',
    'Hidden skills':'Claim three talents that only come out at parties. Make one up.',
    'On the road':'Describe three surprises from road trips. Can you slip in a made-up detour?',
    Quirks:'Describe three things you do every morning. Make one sound just plausible enough.',
  },
  rank:{
    Everyday:'Rank four things to keep within reach on the couch. Can you defend putting the remote last?',
    Showtime:'Rank four props for a magic show. Can you make a case for a kitchen whisk?',
    Survival:'You’re stranded on an island. Can you convince everyone a mirror outranks a fishing rod?',
    'What if?':'Rank four things you might take to the Moon. What could you do with a roll of tape?',
  },
  imposter:{
    'Around the house':'doorbell','Around town':'crosswalk','At a party':'confetti','At a wedding':'bouquet',
    'At school':'chalkboard','At the airport':'passport','At the fair':'Ferris wheel','At the movies':'popcorn',
    'Awkward moments':'forgotten name','Bad luck':'flat tire',Birds:'pelican','Body parts':'elbow',Camping:'tent',
    Cities:'Paris',Drinks:'lemonade',Fruit:'pineapple','Getting around':'scooter','Group chat':'voice note',
    'In the garden':'watering can','In the kitchen':'spatula','In your closet':'raincoat',Jobs:'dentist',
    'Little joys':'warm socks','Midnight snacks':'leftover pizza',Music:'drum solo','Myth and magic':'unicorn',
    'Office life':'conference call','On the farm':'tractor','On the menu':'soup','On vacation':'beach towel',
    'Pet antics':'chasing a tail','Pet peeves':'loud chewing','Sea life':'jellyfish',Space:'moon landing',
    'Special events':'graduation',Sports:'tennis',Superpowers:'invisibility','Sweet treats':'cupcake',
    Technology:'drone','The great outdoors':'waterfall','Things you hear':'thunder',Tools:'hammer',
    'Toys and games':'kite',Vegetables:'broccoli','Whodunit?':'fingerprint','Wild animals':'rhinoceros',
    'Wild weather':'tornado','World landmarks':'Eiffel Tower',
    'Beach day':'sandcastle','At a concert':'encore','Road trips':'rest stop','Costume party':'cape',
    'At the gym':'jump rope','Creature features':'whiskers','In a castle':'drawbridge',
    'Family reunion':'group photo','Arcade night':'prize tickets','DIY mishaps':'crooked shelf',
  },
}

export function challengeFor(id:Game,settings?:LaunchOptions){
  const topic=settings?.topics?.[0]
  if(topic){
    if(id==='quiz'||id==='vault'){
      const question=topic==='NBA'&&settings?.difficulty==='easy'?easierNBA:
        topic==='NBA'&&settings?.difficulty==='medium'?mediumNBA:trivia[topic]
      if(question)return question+(id==='vault'?' Whose answer will you back?':'')
    }
    const clue=clues[id]?.[topic]
    if(clue){
      if(id==='mime')return 'Act out '+clue+'. Can anyone guess it before time runs out?'
      if(id==='relay')return 'Draw '+clue+'. What caption will the next person write?'
      if(id==='draw')return 'Sketch “'+clue+'” without letters or numbers. Who will guess first?'
      if(id==='brain')return 'Pick two one-word clues for “'+clue+'” that other players might use too.'
      if(id==='mood')return clue+' Where will your friend put their pin?'
      if(id==='atlas')return 'Drop your pin on '+clue+'. How close can you get without looking it up?'
      if(id==='imposter')return 'The word is “'+clue+'.” Give a clue that convinces the others without giving it away.'
      return clue
    }
  }
  return profiles[id].sample
}
