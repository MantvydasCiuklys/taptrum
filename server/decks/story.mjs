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

export const storyCards = words.map((target,i) => ({
  target,
  hook:openings[Math.floor(i/twists.length)]+' '+twists[i%twists.length],
}))
