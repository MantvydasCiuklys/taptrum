const openings = [
  'At the school reunion,', 'Just before sunrise,', 'On our first date,', 'When the lights went out,',
  'At the end of the rainbow,', 'In the world’s smallest town,', 'On the first trip to Mars,', 'At the awards dinner,',
  'As the train pulled away,', 'Right after the big race,', 'In a castle above the clouds,', 'At our secret meeting,',
  'At the costume party,', 'Inside an empty museum,', 'In the middle of the ocean,', 'Halfway through the wedding,',
  'On the last day of school,', 'Backstage at the talent show,', 'At the top of the mountain,', 'After the parade,',
  'On a very slow elevator,', 'At the world championships,', 'In the hotel lobby,', 'When the music stopped,',
  'At a picnic on the moon,', 'On a rainy Tuesday,', 'On the last bus home,', 'At the annual village festival,',
  'Just as the movie began,', 'During our first lesson,', 'On a tiny island,', 'At the end of the treasure hunt,',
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
`.trim().split(/\s+/)

export const storyCards = words.map((target,i) => ({
  target,
  hook:openings[Math.floor(i/twists.length)]+' '+twists[i%twists.length],
}))
