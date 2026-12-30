// Keep the order stable. Host history stores indexes, including when a
// group changes categories between games. A slash adds an accepted spelling.
const lists = [
  ['Wild things', `
    penguin giraffe elephant zebra monkey gorilla kangaroo koala panda leopard tiger lion cheetah
    camel rhino/rhinoceros hippo/hippopotamus sloth llama squirrel beaver skunk rabbit/bunny fox
    wolf bear deer moose porcupine otter raccoon hedgehog platypus meerkat bat hyena armadillo
    donkey goat sheep pony pig cow rooster/cockerel turkey badger buffalo bison antelope
    hamster ferret kitten puppy husky poodle bulldog dalmatian chihuahua corgi mole possum/opossum
  `],
  ['Wings & waves', `
    dolphin whale shark jellyfish octopus starfish seahorse seal walrus lobster crab shrimp/prawn
    swordfish salmon tuna goldfish eel stingray pufferfish squid oyster clam turtle coral tadpole
    frog snake crocodile alligator chameleon gecko cobra python lizard tortoise parrot flamingo
    eagle peacock crow pigeon owl sparrow ostrich swan duck toucan pelican woodpecker seagull/gull
    vulture butterfly caterpillar bee wasp ant beetle mosquito spider snail ladybird/ladybug worm
    scorpion dragonfly cricket grasshopper cockroach moth firefly
  `],
  ['Snack break', `
    pizza spaghetti dumpling burger/hamburger taco burrito hotdog nachos sushi noodles ramen falafel
    couscous lasagna/lasagne curry sandwich toast baguette bagel pretzel croissant pancake waffle
    sausage bacon omelet/omelette meatball kebab/kabob soup salad steak popcorn fries/frenchfries crisps/chips cheese
    butter yogurt/yoghurt milk ketchup mustard mayonnaise/mayo vinegar pepper garlic pickle olive
    mushroom potato tomato avocado broccoli carrot cucumber onion cabbage spinach pumpkin celery
    corn peas peanut almond coconut pineapple strawberry banana watermelon lemon apple orange kiwi
    blueberry mango cherry peach grapes pear raspberry
  `],
  ['Sweet tooth', `
    chocolate cookie/biscuit marshmallow caramel jelly lollipop donut/doughnut cupcake muffin brownie
    cheesecake sundae sorbet gelato honey syrup sugar cinnamon vanilla fudge custard pudding
    tiramisu toffee gingerbread truffle candy/sweets pie cake licorice/liquorice mint popsicle
    bubblegum lemonade smoothie milkshake espresso cappuccino coffee tea soda cola juice cocoa
  `],
  ['At home', `
    pillow blanket mattress hammock cushion sofa/couch armchair rug carpet lamp candle mirror curtain
    wardrobe/closet hanger shelf drawer wallpaper clock alarm television/tv remote fireplace chimney
    window doorbell gate key doormat staircase/stairs balcony attic basement garage fence toolbox
    hammer ladder drill screwdriver paintbrush tape broom mop vacuum bucket sink shower bathtub/bath
    towel soap toothbrush toothpaste shampoo razor sponge tissue toilet plunger laundry iron kettle
    teapot mug toaster blender microwave oven fridge/refrigerator freezer dishwasher whisk spatula
    fork spoon knife chopsticks ladle apron corkscrew saucepan napkin/serviette coaster straw tray
  `],
  ['In your bag', `
    wallet purse padlock passport ticket money coin receipt notebook diary pencil eraser/rubber pen
    ruler scissors marker crayon chalk paperclip sticker stamp envelope postcard letter book comic
    map compass binoculars flashlight/torch camera tripod film battery charger cable phone/mobile/cellphone/smartphone
    tablet laptop keyboard mouse headphones earphones speaker microphone radio watch ring bracelet
    necklace earring sunglasses glasses lipstick comb hairbrush perfume sunscreen/sunblock
    umbrella water bottle lunchbox whistle bandage medicine floss gum badge calculator
  `],
  ['Out & about', `
    airport runway suitcase baggage/luggage hotel hostel motel campsite tent carnival circus zoo
    aquarium museum library theater/theatre cinema stadium arena gym classroom school playground
    office factory hospital pharmacy bank court prison/jail church castle palace cathedral tower
    lighthouse harbor/harbour pier dock canal tunnel bridge road highway/motorway sidewalk/pavement
    crosswalk roundabout fountain statue park garden farm barn ranch windmill greenhouse bakery
    restaurant cafe supermarket mall market kitchen diner beach island pool elevator/lift escalator
    university station concert festival parade wedding picnic
  `],
  ['On the move', `
    airplane/aeroplane/plane helicopter rocket spaceship satellite balloon parachute glider jet
    submarine ferry yacht sailboat raft kayak canoe ship speedboat train subway/metro tram bus
    taxi/cab ambulance limousine/limo tractor truck/lorry motorcycle/motorbike scooter bicycle/bike
    skateboard snowboard rollerblades sled/sledge wheelchair surfboard wakeboard carriage wagon
    engine tire/tyre wheel brake seatbelt helmet anchor paddle oar sail propeller windshield/windscreen
    speedometer joystick drone
  `],
  ['Dress up', `
    crown tiara wig mask costume cape scarf tie bowtie suit shirt blouse jacket coat sweater/jumper
    hoodie cardigan jeans trousers/pants shorts skirt dress uniform pajamas/pyjamas swimsuit bikini
    glove mitten sock boot sandal slipper sneaker/trainer shoe heel shoelace belt button zipper/zip
    pocket buckle collar hat cap backpack makeup tattoo mustache/moustache beard bangs/fringe
    ponytail braid ribbon bow pin needle thread knitting wool silk leather denim velvet lace
  `],
  ['Great outdoors', `
    mountain volcano canyon valley cliff cave waterfall desert river ocean lake pond swamp forest
    jungle meadow stream hill glacier iceberg avalanche earthquake tsunami tornado hurricane
    thunder lightning rainbow storm blizzard cloud fog rain snow hail wind sun moon star planet comet
    meteor galaxy universe solar eclipse shadow sunrise sunset midnight spring summer winter autumn/fall
    flower rose tulip daisy sunflower cactus leaf tree root branch grass bamboo moss sand mud rock pebble
    shell crystal diamond gold silver fire flame smoke ice fossil dinosaur skeleton
  `],
  ['After hours', `
    bowling tennis badminton soccer/football baseball basketball volleyball rugby golf hockey boxing
    swimming running surfing climbing skiing skating wrestling karate yoga ballet juggling gymnastics
    referee medal trophy goal team marathon race chess checkers/draughts domino dice puzzle cards
    dart magic clown puppet kite robot doll marble bubble paint drawing photo painting
    guitar piano drum violin flute trumpet saxophone harp accordion orchestra singer song dance disco
    karaoke band stage spotlight audience applause superstar movie cartoon animation
  `],
  ['Tall tales', `
    dragon unicorn mermaid fairy witch wizard ghost vampire werewolf zombie monster giant goblin troll
    elf dwarf genie pirate knight princess prince queen king emperor hero superhero villain thief ninja
    detective spy cowboy astronaut alien mummy scientist genius magician angel devil
    potion wand spell treasure chest sword shield arrow wish dream
    nightmare curse luck secret mystery riddle adventure rescue maze trap poison dungeon
  `],
  ['Wild things', `
    horse chimp/chimpanzee orangutan baboon gibbon lemur gazelle impala wildebeest warthog aardvark
    anteater jaguar puma/cougar lynx panther bobcat jackal coyote dingo reindeer elk
    alpaca weasel mink chipmunk groundhog chinchilla rat gerbil shrew lamb calf
    foal fawn piglet cub bull ram yak
  `],
  ['Wings & waves', `
    puffin goose raven macaw stork heron falcon hawk kingfisher robin canary
    albatross emu chicken hen parakeet magpie hummingbird condor narwhal orca manta
    anchovy sardine herring scallop seabird manatee newt toad slug
  `],
  ['Snack break', `
    dip salsa guacamole hummus rice aubergine/eggplant lettuce leek cauliflower asparagus radish
    lentil bean chickpea meatloaf roast tortilla sauce pita crust basil parsley
  `],
  ['Sweet tooth', `
    macaron eclair pastry jam marmalade molasses sherbet meringue mousse flan shortbread
    sprinkles icing/frosting date praline bonbon crumble taffy butterscotch peppermint parfait cobbler
    tart strudel baklava crepe churro gumdrop jellybean scone wafer honeycomb fondue
    glaze pistachio hazelnut raisin nougat marzipan latte mocha trifle fritter boba
    punch blackberry plum apricot nectarine fig lychee papaya pomegranate honeydew cranberry
    currant
  `],
  ['At home', `
    bookshelf dresser doorknocker windowsill doorknob lock keyhole doorstep radiator heater furnace
    fan detergent bleach basket
  `],
  ['In your bag', `
    lipgloss hairpin handkerchief keychain bookmark compact powder brush folder binder pouch
    journal calendar sharpener stapler highlighter ink stencil magnet glue sketchbook earbuds
    notepad earplug touchscreen selfie cash change blusher tag snack
  `],
  ['Out & about', `
    skyscraper carousel rollercoaster playhouse funfair campfire bonfire lane plaza square city
    village town street suburb florist barbershop salon dentist nursery workshop alley
    cottage mansion
  `],
  ['On the move', `
    boat gondola catamaran dinghy steamboat lifeboat hovercraft speedway freighter paddleboard cruise
    hangar biplane blimp airship shuttle pilot cockpit forklift bulldozer steamroller tanker
    van minivan convertible minibus motorhome monorail locomotive railway platform caboose cart
    chariot stroller/pushchair ski unicycle tricycle skate bobsled kart moped pickup accelerator
    clutch pedal
  `],
  ['Dress up', `
    turtleneck vest/waistcoat overcoat tuxedo blazer raincoat poncho robe miniskirt gown trunks
    blush slacks loafer suspender corset clog sari moccasin stocking tights leggings
    tracksuit brooch pendant pearls ruby emerald headband beret bonnet veil hood
    turban beanie cuff
  `],
  ['Great outdoors', `
    slope coast thunderstorm snowflake snowman puddle raindrop sandcastle wave tide creek
    marsh dune oasis breeze mist dawn
  `],
  ['After hours', `
    jigsaw handball squash archery kickball jump skateboarding hiking fishing camping cycling
    workout banjo cello harmonica clarinet ukulele music melody rhythm chorus canvas
    sketch art director backstage actor
  `],
  ['Tall tales', `
    ogre gremlin pegasus sorcerer demon cyclops centaur phoenix griffin outlaw dagger
    armor/armour throne fortress jewel door labyrinth cauldron broomstick cloak feather wings
    kingdom warlock enchantment fairyland voyage empress oracle goblet scroll lantern spellbook
    spellcaster gargoyle tooth destiny paladin
  `],
]

export const brainWords = lists.flatMap(([category, list]) =>
  list.trim().split(/\s+/).map(entry => {
    const [word, ...aliases] = entry.split('/')
    return { category, word, aliases }
  }))
