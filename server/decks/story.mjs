const openings = [
  'At the school reunion,', 'Just before sunrise,', 'On our first date,', 'When the lights went out,',
  'At the end of the rainbow,', 'In the world’s smallest town,', 'On the first trip to Mars,', 'At the awards dinner,',
  'As the train pulled away,', 'Right after the big race,', 'In a castle above the clouds,', 'At our secret meeting,',
  'At the costume party,', 'Inside an empty museum,', 'In the middle of the ocean,', 'Halfway through the wedding,',
  'On the last day of school,', 'Backstage at the talent show,', 'At the top of the mountain,', 'After the parade,',
  'On a very slow elevator,', 'At the world championships,', 'In the hotel lobby,', 'When the music stopped,',
  'At a picnic on the moon,', 'On a rainy Tuesday,', 'On the last bus home,', 'At the annual village festival,',
  'Just as the movie began,', 'During our first lesson,', 'On a tiny island,', 'At the end of the treasure hunt,',
  'On the first day of my new job,', 'Just before the curtain fell,', 'At the grand opening of the zoo,', 'On a floating restaurant,',
  'During the school play,', 'At a royal banquet,', 'On a crowded train,', 'Just before the countdown ended,',
  'Under the giant circus tent,', 'When the wind changed direction,', 'On the way to the dentist,', 'Inside an ancient pyramid,',
  'At the midnight market,', 'During the world’s longest speech,', 'As the final whistle blew,', 'At a robot convention,',
]

const twists = [
  'our host whispered', 'nobody expected', 'I reached for', 'we found a mysterious',
  'the only way out was', 'a woman in a cape', 'everyone started', 'my best friend said',
  'the loudspeaker announced', 'somebody handed me', 'my phone suddenly', 'the map pointed to',
]

const words = `
  penguin banana suitcase volcano glitter detective popcorn bicycle whisper lobster pajamas trumpet
  royal ghost airport pineapple ladder birthday lemon dragon circus dolphin camera mirror
  tiger pirate cookie submarine robot rainbow pancake socks balloon jacket crown waterfall
  glittery elephant disco umbrella wig secret thunder turtle astronaut helicopter sausage castle
  mustache chicken marshmallow potato cactus chocolate frog snowman rocket shampoo confetti sunglasses
  giraffe blanket mermaid microphone lightning goldfish noodles wizard karaoke slippers spoon chef
  pickle piano hamster superhero monster hammock diamond pillow alien pizza jungle tornado
  skateboard kitten raft puppet yogurt cupcake costume honey dinosaur tractor perfume garlic
  library sandwich taxi magic pocket donut cowboy medal magnet mountain sunset fridge
  rabbit guitar spoonful shark toast flower broccoli muffin fossil sparkle football wand
  octopus jellybean jellyfish candle truck broom treasure mango trophy lagoon sleeping mailbox
  motorcycle cake whale bubble computer giant whispering leopard raccoon flamingo parade avocado
  sneaky purple wobble grumpy tiny unlucky dramatic fancy hungry suspicious invisible slippery
  suddenly quietly loudly secretly accidentally proudly bravely slowly wildly politely upside-down awkwardly
  screamed vanished bounced laughed sneezed floated exploded danced escaped tickled melted appeared
  karate thunderstorm wedding spaghetti mustard lettuce burger chips pear strawberry blueberry salad
  rocketship captain painting radio feather drum owl doctor wallet coin whistle toothbrush
  sandcastle clouds echo superheroine comet spider parachute canyon sunrise forest sunflower peanut
  llama pony rooster seagull dragonfly pelican hedgehog woodpecker kangaroo squirrel gorilla snail
  ring necklace bracelet tuxedo earring belt boots shoelace hat glove cape helmet
  trapdoor tunnel spaceship propeller train uniform engine stairs cannon sled canoe anchor
  notebook bell flashlight headphones poster statue postcard diary laptop stamp sticker newspaper
  wizardry goblin fairy knight vampire mummy ghostly prince queen troll genie werewolf
  sneeze applause hiccup giggle grin sound song puddle dream nap dance clue
  blizzard beach snow storm lake river sunshine wind rain ice planet galaxy
  fries falcon caramel pepper peach waffles pie syrup custard brownie cinnamon coconut
  coach diver scientist teacher baker dancer actor artist magician singer dentist farmer
  spiderweb bathtub chair table lamp curtains couch carpet attic bellhop pillowcase doorbell
  cobra goat crocodile koala zebra donkey camel bison butterfly lizard peacock panda
  bowling medallion soccer trampoline hockey golf chess darts puzzle skating tennis juggling
  lighthouse meteor snowflake ship asteroid backpack firework chimney telescope kite potion shadow
  money fortune luck surprise riddle clip crystal letter message button ticket clock
  trembled tiptoed promised shouted waved remembered whispered forgot yawned gasped wobbled announced
  carefully usually mysteriously gently quickly strangely nervously honestly happily easily finally silently
  impossible ordinary gigantic jealous hilarious magical curious famous last confused clever sleepy
  immediately almost never again tonight tomorrow yesterday instead maybe once twice already
  chanted smiled cried jumped sang ran flew swam hopped clapped spun winked
  stumbled fell tumbled slid rolled crawled marched dashed followed nodded snored skipped
  green orange pink blue yellow golden silver red spotted striped shiny fluffy
  second enormous silly handsome calm proud brave clumsy damp serious foolish lucky
  under behind beside outside inside across above through around beyond between near
  everybody somebody nobody anyone nothing something everything myself ourselves them friends family
  wanted asked decided called knew believed tried needed loved found heard saw
  carried watched brought dropped threw caught grabbed opened closed locked pushed pulled
  cheerfully sadly kindly eagerly patiently clearly probably really very too more absolutely
  because but while whenever unless before after though since until and yet
  strange brilliant beautiful delicious terrible perfect wonderful dangerous ridiculous surprised friendly cheerful
  finale ending question answer truth promise memory breakfast dinner party holiday adventure
`.trim().split(/\s+/)

const originals = words.map((target,i) => ({
  target,
  hook:openings[Math.floor(i/twists.length)]+' '+twists[i%twists.length],
}))

// Standalone openers alternate with the original mix-and-match prompts.
// Keep the original card order for returning hosts.
const extra = [
  ['teapot', 'The washing machine finished its cycle and out climbed'],
  ['shoebox', 'Halfway through dinner our fridge started reading'],
  ['doormat', 'My aunt keeps a tiny locked room for'],
  ['vacuum', 'All my houseplants voted to ban'],
  ['sock', 'Nobody warned the babysitter about'],
  ['kettle', 'The last time we opened the junk drawer'],
  ['doorknob', 'At exactly seven our sofa turns into'],
  ['blender', 'The new house came with a lifetime supply of'],
  ['rug', 'Our welcome mat had a message for'],
  ['spatula', 'I hired a professional to fold'],
  ['jar', 'Our kitchen sink leads straight to'],
  ['mattress', 'The landlord said we could keep the'],
  ['acorn', 'A polite bear knocked twice and offered us'],
  ['watermelon', 'Our campsite had five stars until'],
  ['riverbank', 'The hiking guide gave the map to'],
  ['summit', 'A trail of tiny footprints led behind'],
  ['beehive', 'The ranger won’t let anyone in without'],
  ['moss', 'It took six people to catch a runaway'],
  ['picnic', 'The first person to climb this hill gets'],
  ['binoculars', 'The sea went quiet when we mentioned'],
  ['mud', 'We set a trap for the creature that steals'],
  ['cave', 'A tree fell in the forest and shouted'],
  ['campfire', 'We woke up to find the tide had brought us'],
  ['twig', 'An hour into birdwatching a bird started'],
  ['sprinted', 'With ten seconds left the referee suddenly'],
  ['burped', 'Our dance instructor took one look at us and'],
  ['saluted', 'The bride tossed the bouquet and it'],
  ['shivered', 'We pressed the only button that said'],
  ['juggled', 'The new robot passed every test except'],
  ['blushed', 'The entire orchestra stopped to watch me'],
  ['hovered', 'The suspect claims the getaway car'],
  ['croaked', 'My parrot only repeats things I say when'],
  ['fainted', 'I sneezed so hard that my neighbor'],
  ['stared', 'Every time the clock struck twelve we'],
  ['apologized', 'The scientist tasted the experiment and'],
  ['barked', 'Our principal climbed onto the desk to'],
  ['soaked', 'I was told to pack light so I only brought'],
  ['smelly', 'Nobody guessed the secret ingredient was'],
  ['spotless', 'My new superpower only works near'],
  ['bouncy', 'We named our boat after the person who'],
  ['glossy', 'My cousin’s wedding invitation came with'],
  ['priceless', 'The painting looked ordinary until someone'],
  ['delicate', 'My uncle insists that breakfast must include'],
  ['fragile', 'The warning label on the package simply read'],
  ['frozen', 'Our ice cream shop refuses to serve'],
  ['wobbly', 'They built the tallest tower entirely from'],
  ['fierce', 'A world record was set today by'],
  ['careless', 'My reflection looked me in the eye and'],
  ['plumber', 'The hotel hired a detective to find the missing'],
  ['cashier', 'Our band needs a drummer who can also'],
  ['judge', 'The magician asked for a volunteer with'],
  ['barber', 'On live television the news anchor forgot'],
  ['firefighter', 'The winner of the cooking contest thanked'],
  ['umpire', 'We arrived at the concert dressed as'],
  ['gardener', 'My job interview got weird when they asked'],
  ['lifeguard', 'A stranger in a tuxedo paid me to'],
  ['pilot', 'The museum is looking for an expert on'],
  ['vet', 'The first day at clown school began with'],
  ['librarian', 'At our family talent show Grandma performed'],
  ['tailor', 'My boss gave me a raise for accidentally'],
  ['croissant', 'The only restaurant on Mars serves'],
  ['nachos', 'Room service delivered a silver tray full of'],
  ['pretzel', 'The chef banned all recipes containing'],
  ['cucumber', 'We ordered one small pizza and received'],
  ['lemonade', 'The judges awarded extra points for'],
  ['dumpling', 'The party was going well until dessert'],
  ['sprinkles', 'A message inside my fortune cookie promised'],
  ['ketchup', 'I joined a secret club devoted to'],
  ['bagel', 'My birthday cake had a tiny model of'],
  ['omelet', 'The next person to open the lunchbox must'],
  ['pudding', 'Our vending machine accepts payment in'],
  ['marmalade', 'A handwritten sign outside the bakery said'],
  ['walrus', 'After years of training our goldfish can finally'],
  ['gecko', 'The bird on my windowsill keeps requesting'],
  ['goose', 'The zoo’s newest attraction thinks I am'],
  ['otter', 'My dog started a fan club for'],
  ['pigeon', 'A stray cat followed us all the way to'],
  ['beaver', 'The pet sitter left a five-page note about'],
  ['beetle', 'We hired a horse to teach us how to'],
  ['zookeeper', 'A squirrel just offered to trade its nuts for'],
  ['chameleon', 'A penguin in a raincoat asked whether'],
  ['parakeet', 'We knew the talking animal was lying because'],
  ['rhino', 'A tiny spider took control of the'],
  ['meerkat', 'My pet has a secret life as a'],
  ['password', 'The new app predicts exactly when I will'],
  ['keyboard', 'My phone changed every contact name to'],
  ['satellite', 'A message from the future warned us never to'],
  ['remote', 'Our family group chat accidentally invited'],
  ['speaker', 'The smart doorbell only lets you in if'],
  ['drone', 'We sent a signal into space and got back'],
  ['printer', 'The video call froze just as I was'],
  ['charger', 'The last picture on my lost phone showed'],
  ['battery', 'My headphones started translating the thoughts of'],
  ['internet', 'We asked the smartest computer in the world why'],
  ['alarm', 'The office printer only prints pictures of'],
  ['emoji', 'My fitness tracker gave me a medal for'],
  ['streamers', 'There were two rules at the party and one was'],
  ['ballroom', 'The surprise guest arrived riding a'],
  ['tiara', 'Nobody left the dance floor until we played'],
  ['ribbon', 'At the big reveal everyone gasped except'],
  ['carnival', 'The invitation said to bring your own'],
  ['sparkler', 'We hired a band that only plays when'],
  ['pinata', 'Our award for best costume went to'],
  ['waltz', 'Just as I raised my glass the ceiling'],
  ['glittering', 'The midnight countdown stopped at three because'],
  ['guest', 'A stranger grabbed the microphone and dedicated'],
  ['invitation', 'The DJ promised to play any song about'],
  ['rented', 'At the photo booth the camera refused to'],
  ['magnifier', 'A trail of glitter led from the vault to'],
  ['footprint', 'Someone left a note under my pillow saying'],
  ['skeleton', 'We cracked the code by reading the'],
  ['handwriting', 'The witness remembers a person carrying'],
  ['briefcase', 'The mysterious package was addressed to'],
  ['envelope', 'Inside the safe we found instructions for'],
  ['alibi', 'The only person who saw the whole thing was'],
  ['villain', 'The final clue was hidden inside a'],
  ['locksmith', 'We disguised ourselves as tourists and followed'],
  ['disguise', 'The missing statue came back wearing'],
  ['receipt', 'I can explain why the security camera shows me'],
  ['evidence', 'The detective closed the case after one'],
  ['passport', 'The captain announced an unexpected stop at'],
  ['layover', 'Our first souvenir turned out to be'],
  ['platform', 'The taxi driver offered us a shortcut through'],
  ['luggage', 'Our luggage made it to the hotel before'],
  ['compass', 'The only sign on the island pointed toward'],
  ['carousel', 'The train stopped to let a family of'],
  ['tourist', 'We got lost because the map was drawn by'],
  ['scooter', 'Our flight was delayed by an unusual'],
  ['balcony', 'The hotel room had a spectacular view of'],
  ['sailboat', 'My guidebook had exactly one tip about'],
  ['porthole', 'Ten minutes after launch the astronauts noticed'],
  ['backwards', 'The customs officer wanted to know why we had'],
  ['rubber', 'A crowd gathered to watch the world’s smallest'],
  ['squishy', 'The wish came true but it came with'],
  ['mischief', 'The king declared that every Friday would be'],
  ['chaos', 'A door appeared in the sky and out fell'],
  ['awkward', 'My future self came back to borrow'],
  ['clapping', 'We found a machine that turns laughter into'],
  ['emperor', 'The moon refused to rise until someone'],
  ['sprout', 'Our town’s official sport involves throwing'],
  ['stubborn', 'My shadow went on strike and demanded'],
  ['unicorn', 'It was a perfectly normal Tuesday until a'],
  ['spooky', 'The ghost under my bed is afraid of'],
  ['giddy', 'We finally taught the dragon to stop'],
]

export const storyCards = [...originals, ...extra.map(([target, hook]) => ({target, hook}))]

const phrases = storyCards.map(({hook}) => {
  const parts = hook.toLowerCase().split(/[^a-z]+/)
  return {start:parts.slice(0,3).join(' '), end:parts.slice(-2).join(' ')}
})

// Unused card IDs alone don't prevent a run of “our host whispered”.
// Compare the actual phrases of public openers, never the hidden words.
export function varyStory(indices, previous, starter) {
  if (starter) {
    const visible = new Set(starter.hook.toLowerCase().split(/[^a-z]+/))
    const fresh = indices.filter(i => !visible.has(storyCards[i].target))
    return fresh.length ? fresh : indices
  }
  for (const span of [8, 4, 2, 1]) {
    const used = previous.slice(-span).map(i => phrases[i])
    const fresh = indices.filter(i => !used.some(p => p.start === phrases[i].start || p.end === phrases[i].end))
    if (fresh.length) {
      indices = fresh
      break
    }
  }
  if (previous.length >= 2 && previous.slice(-2).every(i => i < originals.length)) {
    const different = indices.filter(i => i >= originals.length)
    if (different.length) return different
  }
  return indices
}
