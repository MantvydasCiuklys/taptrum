// Keep the first choice correct here. gradedQuiz rotates the answer slot
// and the dealer shuffles the four choices for each room.
function group(easy, medium, hard) {
  return [
    ...easy.map(row => ['Family', 'easy', ...row]),
    ...medium.map(row => ['Family', 'medium', ...row]),
    ...hard.map(row => ['Family', 'hard', ...row]),
  ]
}

export const family = [
  // Farm and pets
  ...group([
    ['A foal trots after its mother. Which animal could she be?', 'A horse', 'A goat', 'A cow', 'A pig', 'A newborn horse can often stand up within an hour.'],
    ['Who might curl up in a box and purr?', 'A kitten', 'A duckling', 'A lamb', 'A puppy', 'Cats can purr while breathing in and out.'],
    ['A hen is sitting on a nest. What is she keeping warm?', 'Eggs', 'Seeds', 'Pebbles', 'Berries', 'A chick grows inside an egg for about three weeks before hatching.'],
    ['Which pet has long ears and usually hops to get around?', 'A rabbit', 'A hamster', 'A guinea pig', 'A parrot', 'Those big ears do two jobs. They catch sounds and help the rabbit cool down.'],
  ], [
    ['What do you call a group of geese walking together?', 'A gaggle', 'A litter', 'A pride', 'A pod', 'In the air, a flying group of geese can be called a skein.'],
    ['A cow wears a bell high in the hills. How does that help the farmer?', 'Find the herd', 'Measure the milk', 'Tell the time', 'Predict rain', 'The bell rings as the cow moves. A farmer can follow the sound even in fog.'],
    ['Which pet is born with a coat of fur and can nibble solid food right away?', 'A guinea pig', 'A hamster', 'A rabbit', 'A kitten', 'A newborn guinea pig can also see and run around soon after birth.'],
    ['A cat rubs its cheeks against a chair. What can it leave behind?', 'Its scent', 'A trail of salt', 'A sticky thread', 'A coat of wax', 'Scent glands on the face let a cat mark things in familiar places.'],
  ], [
    ['Which animal leaves a hoofprint split down the middle?', 'A sheep', 'A pony', 'A donkey', 'A mule', 'A sheep stands on two main toes on each foot. Their hard coverings form a split hoof.'],
    ['What part of a chicken helps it grind food inside its body?', 'Gizzard', 'Comb', 'Crop', 'Wattle', 'A chicken can swallow tiny stones that help its muscular gizzard grind up seeds.'],
    ['How many compartments are in a cow’s stomach?', 'Four', 'One', 'Two', 'Six', 'Tiny organisms in the first compartment help break down tough grass.'],
    ['What does a duckling use to crack its way out of the egg?', 'An egg tooth', 'Its tail feathers', 'A wing tip', 'Its webbed feet', 'A tiny bump on the tip of its bill does the work, then falls off.'],
  ]),
  // Wild neighbors
  ...group([
    ['A squirrel wants to save an acorn for winter. What might it do?', 'Bury it', 'Blow it away', 'Drop it in a lake', 'Feed it to a bird', 'A forgotten stash can turn into a tiny forest if the acorns sprout.'],
    ['What does a duck use like little paddles when it swims?', 'Its webbed feet', 'Its tail feathers', 'Its wings', 'Its bill', 'The skin between the toes spreads out to push against the water.'],
    ['What part of a lion looks like a big furry collar?', 'Its mane', 'Its tail', 'Its claws', 'Its whiskers', 'Most adult male lions grow a mane around the face and neck.'],
    ['What does a baby giant panda drink before it eats bamboo?', 'Milk', 'Pond water', 'Fruit juice', 'Tree sap', 'At birth a giant panda is tiny enough to rest in a pair of hands.'],
  ], [
    ['Which of these big cats has spots shaped like little roses?', 'Leopard', 'Tiger', 'Lion', 'Cheetah', 'Those patterns are called rosettes. A cheetah has solid black spots.'],
    ['How can a fennec fox’s huge ears help in a hot desert?', 'Release heat', 'Store water', 'Carry food', 'Block sand', 'Blood flowing through the large ears can lose heat to the air.'],
    ['A red fox has just been born. What color is its fur likely to be?', 'Brown or gray', 'Bright orange', 'Snow white', 'Striped like a tiger', 'A red coat often comes in around the end of the first month.'],
    ['A deer sheds its antlers. What usually happens next?', 'New antlers grow', 'Horns grow instead', 'The old pair return', 'They stay gone', 'Antlers are made of bone. A soft covering called velvet feeds them as they grow.'],
  ], [
    ['Which bird makes tiny hooks from twigs to fish insects out of holes?', 'New Caledonian crow', 'Common cuckoo', 'European robin', 'Song thrush', 'A crow can trim off side branches and even sharpen the hook with its beak.'],
    ['A woodpecker climbs a tree. What can it use like a kickstand?', 'Stiff tail feathers', 'A folded wing', 'A hooked beak', 'A strip of bark', 'Its feet grip the bark while its tail braces against the tree.'],
    ['A bearded vulture drops bones onto rocks. What is it trying to do?', 'Break up dinner', 'Build a nest', 'Scare its mate', 'Sharpen its beak', 'Bones make up most of this bird’s diet. It can swallow smaller pieces whole.'],
    ['How can a camel keep windblown sand from getting up its nose?', 'Close its nostrils', 'Puff up its cheeks', 'Fold back its ears', 'Lift its upper lip', 'Its nostrils close like little shutters. Long lashes help protect its eyes too.'],
  ]),
  // Under the waves
  ...group([
    ['Which part of a fish helps it get oxygen from water?', 'Gills', 'Tail', 'Scales', 'Fins', 'Water flows across thin surfaces where oxygen can enter the blood.'],
    ['Where does a whale go when it needs a breath?', 'The surface', 'The seabed', 'A coral reef', 'A patch of seaweed', 'A whale takes in air through a blowhole on top of its head.'],
    ['Which sea animal has a round body covered in spines?', 'Sea urchin', 'Seahorse', 'Jellyfish', 'Squid', 'An urchin has tiny tube feet between its spines.'],
    ['Which ocean animal has two big claws and often walks sideways?', 'A crab', 'A dolphin', 'A seal', 'A sea turtle', 'Many crabs have legs that bend sideways, a bit like our knees bend forward and back.'],
  ], [
    ['A pufferfish gets a fright underwater. What does it gulp to swell up?', 'Water', 'Sand', 'Seaweed', 'Bubbles of air', 'When its stomach fills, the fish can become a hard-to-swallow ball.'],
    ['A harbor seal hunts in murky water. What can sense the ripples left by a fish?', 'Its whiskers', 'Its claws', 'Its nose hairs', 'Its ear flaps', 'Even after the fish has gone, a trail of swirling water can give it away.'],
    ['What helps a new sea turtle find the ocean on a dark beach?', 'A bright horizon', 'A parent calling', 'Warm footprints', 'A scent trail', 'The sky over water is often brighter. Beachfront lights can send hatchlings the wrong way.'],
    ['The orca is also called the killer whale. Which family does it belong to?', 'Dolphins', 'Sharks', 'Seals', 'Manatees', 'An orca is the biggest member of the dolphin family.'],
  ], [
    ['What do scallops do to swim away from danger?', 'Clap their shells', 'Wave a tail', 'Flap their fins', 'Make air bubbles', 'Water shoots out when the shells snap shut, pushing the scallop along.'],
    ['What covers the body of a seahorse in place of regular fish scales?', 'Bony plates', 'Thick fur', 'A single shell', 'Soft feathers', 'Its body has rings of little plates, like a suit of armor.'],
    ['What makes the puff above a surfacing whale look like a little cloud?', 'Tiny water drops', 'Smoke', 'Sea salt dust', 'Fish scales', 'Warm, moist breath meets cooler air. Water around the blowhole can join the spray.'],
    ['Which sense helps salmon recognize the water of their home stream?', 'Smell', 'Hearing', 'Sight', 'Touch', 'Young salmon learn the scent of their home stream before heading out to sea.'],
  ]),
  // Little creatures
  ...group([
    ['An ant is carrying lunch. How many legs does it have?', 'Six', 'Four', 'Eight', 'Ten', 'Like other insects, an ant has three pairs of legs.'],
    ['What does a garden snail leave behind as it slides along?', 'A shiny trail', 'A line of petals', 'A row of holes', 'A strip of dry sand', 'The slippery trail is mucus. It helps the snail glide over rough places.'],
    ['Which part of a grasshopper acts like a springboard for a big leap?', 'Long back legs', 'Short front legs', 'Antennae', 'Jaws', 'Powerful muscles straighten the back legs in a flash and launch the grasshopper.'],
    ['Which insect has front legs that look like hands held in prayer?', 'Praying mantis', 'Honeybee', 'Grasshopper', 'Dragonfly', 'A mantis can snap those front legs out to grab its food.'],
  ], [
    ['A ladybug helps a garden by eating which tiny plant pests?', 'Aphids', 'Bees', 'Earthworms', 'Butterflies', 'Even young ladybugs eat aphids. At that stage they look like tiny alligators.'],
    ['Which part of a firefly lights up?', 'Its abdomen', 'Its eyes', 'Its wings', 'Its feet', 'A chemical reaction in the lower part of its body produces light.'],
    ['How do many ants mark the best path to a tasty crumb?', 'A scent trail', 'Tiny footprints', 'A line of pebbles', 'Loud clicks', 'Other ants follow the chemical clues and can strengthen the trail on their way back.'],
    ['What shape are the little cells in a honeybee’s comb?', 'Hexagons', 'Circles', 'Triangles', 'Pentagons', 'Six-sided cells fit together neatly with no gaps.'],
  ], [
    ['Before a dragonfly gets its wings, where does it spend most of its life?', 'Underwater', 'Inside a tree', 'In a flower', 'On a bird’s back', 'A young dragonfly hunts in ponds or streams before climbing out for its final molt.'],
    ['How many wings does a housefly use for flying?', 'Two', 'Four', 'Six', 'Eight', 'Its second pair became tiny balancing organs that help it steer.'],
    ['A silk moth’s caterpillar makes a long thread. What does it build with it?', 'A cocoon', 'A food trap', 'A nest for eggs', 'A ladder to a leaf', 'One silkworm can spin hundreds of meters of thread around itself.'],
    ['A moth’s wing looks dusty under a magnifying glass. What makes the pattern?', 'Tiny scales', 'Drops of oil', 'Pollen grains', 'Bits of silk', 'The scales overlap like tiles on a roof. A butterfly’s wings have them too.'],
  ]),
  // Seeds and sprouts
  ...group([
    ['What part of a rose is usually red, pink or yellow?', 'Petals', 'Roots', 'Thorns', 'Stems', 'Bright petals help flowers catch the eye of visiting insects.'],
    ['Which of these fruits has one big stone in the middle?', 'Peach', 'Apple', 'Orange', 'Pear', 'If you could see inside the hard stone, you’d find a seed.'],
    ['You split a long green pod and find a row of little green balls. What are they?', 'Peas', 'Plums', 'Grapes', 'Olives', 'Each pea is a seed. A pod is the plant’s own little seed case.'],
    ['What do you call a baby tree with a thin trunk?', 'Sapling', 'Twig', 'Stump', 'Log', 'A sapling is still young enough for its trunk to bend easily.'],
  ], [
    ['A potato has sprouted tiny shoots. What are the spots they grew from called?', 'Eyes', 'Ears', 'Noses', 'Teeth', 'Each eye is a bud that can grow into part of a new plant.'],
    ['A bean seed grows on its side. Which way does its first root usually turn?', 'Down', 'Toward the Sun', 'Up', 'Always east', 'Tiny heavy particles inside root cells help the plant sense gravity.'],
    ['Why do burrs hitch a ride on your socks after a walk through long grass?', 'Tiny hooks', 'Wet glue', 'Fine roots', 'A sticky syrup', 'Hooks snag loose threads. That free ride can carry seeds far from the parent plant.'],
    ['What is a pine tree’s needle really a type of?', 'Leaf', 'Root', 'Flower', 'Bark', 'The small surface and waxy coat can help the tree save water.'],
  ], [
    ['What helps a coconut float to a new island?', 'A fibrous husk', 'A long stem', 'A waxy leaf', 'Tiny fins', 'Spaces in the thick outer husk trap air, giving the seed a life jacket.'],
    ['Which fruit forms when many flowers grow into one big fruit?', 'Pineapple', 'Apricot', 'Lemon', 'Avocado', 'Each little patch on the skin marks one flower’s contribution.'],
    ['A gardener cuts a piece of mint and puts it in water. What can sprout from the stem?', 'Roots', 'Seeds', 'Thorns', 'Bark', 'This is called growing from a cutting. The new plant carries the same genes as its parent.'],
    ['What part of a plant is the knobbly ginger used in cooking?', 'An underground stem', 'A root', 'A seed pod', 'A flower bud', 'It’s called a rhizome. Buds along it can grow into new shoots.'],
  ]),
  // The human body
  ...group([
    ['What part of your face helps keep bits of dust out of your eyes?', 'Eyelashes', 'Lips', 'Earlobes', 'Chin', 'A touch on your lashes can make you blink before you even think about it.'],
    ['Which part of your body bends when you nod yes?', 'Neck', 'Wrist', 'Ankle', 'Elbow', 'The joint just below your skull helps your head rock up and down.'],
    ['What do we call the first set of teeth you grow as a child?', 'Baby teeth', 'Wisdom teeth', 'Adult teeth', 'Gold teeth', 'The first set saves space for the next set as your jaw grows.'],
    ['Where would you find your heel?', 'Back of your foot', 'Tip of your nose', 'Front of your knee', 'Palm of your hand', 'The bone there is the largest bone in your foot.'],
  ], [
    ['What helps you move food around inside your mouth while you chew?', 'Tongue', 'Chin', 'Eyebrows', 'Nose', 'Your tongue is a team of muscles that also helps you speak.'],
    ['After you swallow a bite of food, which tube carries it to your stomach?', 'Esophagus', 'Windpipe', 'Small intestine', 'Aorta', 'The muscles of this food pipe squeeze in waves to push your meal along.'],
    ['What happens to the size of your chest when you take a deep breath in?', 'It expands', 'It shrinks', 'It stays the same', 'It flattens', 'Your ribs lift and a muscle called the diaphragm moves down to make room.'],
    ['Which movement can help you clear a tickle in your nose?', 'Sneezing', 'Yawning', 'Hiccuping', 'Shivering', 'A sudden rush of air can help sweep away dust or pollen.'],
  ], [
    ['What do the little hairs inside your nose help trap?', 'Dust', 'Sounds', 'Sunlight', 'Heat from food', 'Sticky mucus catches even smaller particles that make it past the hairs.'],
    ['Which usually grows faster on the same person?', 'Fingernails', 'Toenails', 'They grow equally', 'It changes hourly', 'Fingernails can grow roughly twice as fast as toenails.'],
    ['Where would you find a part of your body called the hard palate?', 'Roof of your mouth', 'Sole of your foot', 'Tip of your nose', 'Back of your hand', 'It’s a bony divider. Your mouth is on one side and your nose is above it.'],
    ['Which part of your body has both a hammer and an anvil?', 'Middle ear', 'Lower jaw', 'Wrist', 'Knee', 'Together with the stirrup, these tiny bones carry sound vibrations deeper into the ear.'],
  ]),
  // Weather watch
  ...group([
    ['Which keeps rain off your head by opening like a little roof?', 'Umbrella', 'Scarf', 'Boot', 'Glove', 'The folding bars under the fabric are called ribs, just like the bones in your chest.'],
    ['Which would you see in the sky during a snowstorm?', 'Ice crystals', 'Hot sparks', 'Grains of sugar', 'Tiny bits of wool', 'Snowflakes are made of ice crystals that can stick together as they fall.'],
    ['A tree’s branches are waving. What is pushing them back and forth?', 'Moving air', 'Sunlight', 'Birdsong', 'A shadow', 'Wind is air on the move. You can feel it even when you can’t see it.'],
    ['Which part of a house catches rain and guides it to a drainpipe?', 'Gutter', 'Chimney', 'Doorbell', 'Fence', 'A little slope helps water run along the gutter instead of sitting still.'],
  ], [
    ['Where would a snowman get the least sunlight on a sunny afternoon?', 'Under a thick roof', 'On an open field', 'On a sunny slope', 'On a bare hilltop', 'A snowman in the shade gets less energy from sunlight and can melt more slowly.'],
    ['Why can you see your breath in cold air?', 'Tiny drops form', 'Heat turns blue', 'Cold air glows', 'You make smoke', 'Water vapor in warm breath cools quickly and turns into a little cloud.'],
    ['Which tool would help you find out how much rain fell in your yard?', 'Rain gauge', 'Weather vane', 'Compass', 'Stopwatch', 'A scale on the container tells you the depth of rain that fell.'],
    ['What shape is a small raindrop as it falls through the sky?', 'Nearly round', 'Pointed on top', 'A flat disk', 'A tiny cube', 'Bigger drops flatten underneath. The largest can look a bit like a hamburger bun.'],
  ], [
    ['A weather report says a north wind is coming. Which way will it push a balloon?', 'South', 'North', 'East', 'West', 'A wind gets its name from the direction it comes from.'],
    ['What lets a weather balloon get bigger as it climbs?', 'Lower air pressure', 'More sunlight', 'Stronger gravity', 'Thicker clouds', 'With less air pressing from outside, the gas inside can expand.'],
    ['What can make a puddle seem to appear on a hot road far ahead?', 'Light bending', 'Dust turning shiny', 'Water under asphalt', 'Melting rubber', 'Layers of hot and cool air can bend light from the sky into your eyes.'],
    ['What would a hurricane be called in the western North Pacific?', 'Typhoon', 'Blizzard', 'Monsoon', 'Tornado', 'The same kind of tropical storm gets different names in different oceans.'],
  ]),
  // Space trip
  ...group([
    ['What do we call a person trained to travel into space?', 'Astronaut', 'Artist', 'Archer', 'Architect', 'Much of an astronaut’s training happens here on Earth.'],
    ['Which shape best matches our planet Earth?', 'A ball', 'A flat disk', 'A cube', 'A ring', 'Earth bulges a little around its middle as it spins.'],
    ['What gives Earth most of the light and heat at the beach?', 'The Sun', 'The Moon', 'The stars at night', 'The ocean floor', 'Even on a cloudy day, light from the Sun reaches the ground.'],
    ['What do astronauts leave in the dust when they walk on the Moon?', 'Boot prints', 'Muddy puddles', 'Grass stains', 'Snow trails', 'No rain or wind comes along to wash or blow the marks away.'],
  ], [
    ['What shape do drops of water take when floating freely in a space station?', 'Little balls', 'Cubes', 'Flat sheets', 'Spiky stars', 'The water pulls itself together. On Earth, gravity often squashes big drops.'],
    ['Why does an astronaut need a sealed helmet for a spacewalk?', 'To hold air in', 'To hear the stars', 'To stay on the ship', 'To steer the Moon', 'The helmet is part of a suit that keeps the right air pressure around the astronaut.'],
    ['What do we call the bowl-shaped dents left by space rocks hitting the Moon?', 'Craters', 'Valleys', 'Dunes', 'Oceans', 'The Moon has almost no air to slow incoming rocks or weather to wear away the dents.'],
    ['Which little world used to be counted as our ninth planet?', 'Pluto', 'Titan', 'Europa', 'Ceres', 'Pluto is now called a dwarf planet. It even has moons of its own.'],
  ], [
    ['How can ice survive on Mercury, so close to the Sun?', 'In deep shadows', 'Inside a thick sky', 'Under tall trees', 'In polar oceans', 'Near the poles, some crater floors never get direct sunlight.'],
    ['Why would a normal compass struggle to point north on the Moon?', 'No global field', 'Too little sunlight', 'Far too much air', 'No north pole', 'Some Moon rocks are magnetic. The Moon lacks a strong magnetic field like Earth’s.'],
    ['What color can the sky look near the setting Sun on Mars?', 'Blue', 'Bright green', 'Purple', 'Black', 'Fine dust lets blue light stay close to the Sun’s direction at sunset.'],
    ['What are the dark, flat “seas” on the Moon mostly made of?', 'Old lava flows', 'Frozen water', 'Black sand dunes', 'Deep salt lakes', 'Long ago, molten rock flooded large low areas and cooled into dark plains.'],
  ]),
  // Mini science lab
  ...group([
    ['Which object will usually bounce highest when dropped on a hard floor?', 'A rubber ball', 'A sock', 'A sponge', 'A soft pillow', 'The ball squashes when it lands, then springs back into shape.'],
    ['Squeeze a hollow bath toy underwater. What can the trapped air make as it escapes?', 'Bubbles', 'Steam', 'Foam rubber', 'Crystals', 'Each bubble is a little pocket of air rising toward the surface.'],
    ['Which would let the most light through a window?', 'Clear glass', 'A metal sheet', 'A brick wall', 'A thick blanket', 'A clear window lets you see the view because light travels through it.'],
    ['Which takes up more space, a full balloon or the same balloon with its air let out?', 'The full one', 'The empty one', 'They are equal', 'It depends on color', 'Air takes up space even though you can’t see it.'],
  ], [
    ['A red toy car sits in a room with no light at all. What color can you see?', 'None', 'Red', 'White', 'A dull pink', 'You only see the toy when some light from it reaches your eyes.'],
    ['A balloon flies around the room as it lets out air. Which way does it push itself?', 'Away from the jet', 'Toward the jet', 'Straight down', 'Straight up', 'The escaping air pushes the balloon the other way. Rockets use the same idea.'],
    ['Why does a swing go higher when you push it at just the right time?', 'You add energy', 'You cut gravity', 'The ropes shorten', 'The seat gets light', 'A little push in time with each swing can build up a big motion.'],
    ['You hold a flashlight closer to your hand. What happens to its shadow on the wall?', 'It gets bigger', 'It gets smaller', 'It turns white', 'It flips over', 'Your hand gets in the way of a bigger spread of light from the flashlight.'],
  ], [
    ['Why can a paper clip pick up a second clip while hanging from a magnet?', 'It gets magnetized', 'It becomes sticky', 'It melts a little', 'It gains weight', 'A steel clip can act like a little magnet while it’s near a stronger one.'],
    ['A straw makes a squeaky whistle. You cut it shorter and blow again. What changes?', 'A higher note', 'A lower note', 'The same pitch', 'An echo appears', 'A shorter column of air can vibrate faster.'],
    ['A plain paper boat floats. What pushes up on the bottom to hold it up?', 'Water pressure', 'Sunlight', 'Air above the boat', 'Its own weight', 'The upward push is called buoyancy. The same effect can hold up a huge ship.'],
    ['Which part of a lever stays in place while the rest tips back and forth?', 'The pivot', 'The load', 'The long end', 'The handle', 'The pivot is also called the fulcrum. Look for it in the middle of a seesaw.'],
  ]),
  // Color and sound
  ...group([
    ['A painter needs a lighter shade of blue. What paint could they add?', 'White', 'Black', 'Brown', 'Navy', 'A color made lighter with white is called a tint.'],
    ['Which pair of metal disks can a musician crash together?', 'Cymbals', 'Drums', 'Bells', 'Chimes', 'The thin metal keeps shaking and ringing for a moment after the crash.'],
    ['Tap the tight skin on a drum. How does it make a sound?', 'It vibrates', 'It freezes', 'It spins around', 'It unrolls', 'The skin moves back and forth so quickly you hear a beat.'],
    ['Which sound is usually higher in pitch than the others?', 'A mouse squeak', 'A deep growl', 'A bass drum', 'A low rumble', 'High sounds come from faster vibrations.'],
  ], [
    ['A pianist plays C, E and G all at once. What do those notes make?', 'A chord', 'A rest', 'A scale', 'A trill', 'Those three notes played together make a C major chord. Try it on the white keys.'],
    ['Find a group of just two black keys on a piano. Which white key is between them?', 'D', 'A', 'C', 'F', 'The white keys around that pair go C, D, E. The middle one is D.'],
    ['When everyone sings the same tune at the same time and pitch, what’s that called?', 'Unison', 'A solo', 'A duet', 'An echo', 'Singers can still sound different from one another while hitting the same notes.'],
    ['A brass player slides a long tube in and out to change notes. What are they playing?', 'Trombone', 'Tuba', 'French horn', 'Cornet', 'Pulling the slide out makes a longer path for the air, helping produce lower notes.'],
  ], [
    ['What makes a violin bow grip the strings as it moves?', 'Rosin', 'Soap', 'Water', 'Cooking oil', 'Players rub a sticky material made from tree resin onto the bow hair.'],
    ['A flute and a violin play the same note just as loudly. What makes them sound different?', 'Tone color', 'Pitch', 'Speed of sound', 'Volume', 'Musicians also call this sound quality timbre. It can help you recognize a friend’s voice.'],
    ['Why does a musician hang a metal triangle from a loop to play it?', 'To let it ring', 'To change its key', 'To make it quieter', 'To keep it warm', 'Try holding a ringing bell by its sides. Your hand can stop the vibrations.'],
    ['What does the little dot after a musical note do to its length?', 'Adds half its value', 'Doubles it', 'Cuts it in half', 'Adds one beat', 'A two-beat note with a dot after it lasts for three beats.'],
  ]),
  // Snack time
  ...group([
    ['Which part of a slice of red watermelon is usually green on the outside?', 'The rind', 'The seeds', 'The juicy center', 'The juice', 'The thick outer rind protects the softer fruit inside.'],
    ['Which fruit often has fuzzy brown skin and a green middle dotted with black seeds?', 'Kiwi', 'Banana', 'Grape', 'Orange', 'The little black seeds make a pattern around the pale center.'],
    ['What helps turn roasted peanuts into a smooth spread when you grind them?', 'Their own oil', 'Their shells', 'Extra water', 'Air bubbles', 'As the nuts break up, tiny drops of oil mix with the solids to make peanut butter.'],
    ['Which snack is made by freezing juice around a stick?', 'An ice pop', 'A muffin', 'A cookie', 'A cracker', 'The juice freezes around the stick and holds it in place.'],
  ], [
    ['A prune started life on a tree. What fruit was it before drying?', 'Plum', 'Apricot', 'Cherry', 'Pear', 'Some plum varieties are especially good for drying because they have plenty of sugar.'],
    ['Which nut often splits its shell open as it ripens on the tree?', 'Pistachio', 'Walnut', 'Chestnut', 'Hazelnut', 'The growing kernel pushes the two sides apart, giving you a head start at snack time.'],
    ['Crack a walnut and look inside. Which body part do the two wrinkly halves resemble?', 'A brain', 'A kneecap', 'A tooth', 'A rib', 'The edible kernel has two crinkled halves, tucked inside a hard shell.'],
    ['Why are there holes in many square crackers?', 'To let steam escape', 'To weigh them down', 'To hold salt', 'To help them float', 'Tiny holes keep the cracker from puffing into a pillow when it bakes.'],
  ], [
    ['A cook hangs plain yogurt in a clean cloth. What happens as liquid drips out?', 'It gets thicker', 'It gets runnier', 'It freezes', 'It turns clear', 'Some of the watery whey drains away. Strained yogurt makes a thick dip.'],
    ['Which makes a potato chip crisp when a thin potato slice fries?', 'Water leaves', 'The oil freezes', 'Salt swells up', 'Water soaks in', 'Water in the potato turns to steam and escapes, leaving a dry, crunchy slice.'],
    ['Which part of a chocolate bar helps it melt so nicely in your mouth?', 'Cocoa butter', 'Sugar crystals', 'Salt', 'Cocoa powder', 'This natural fat melts near body temperature.'],
    ['Which building blocks of protein can make crunchy crystals in aged cheese?', 'Amino acids', 'Fat droplets', 'Milk sugars', 'Starch grains', 'As cheese ages, an amino acid called tyrosine can form tiny white crystals.'],
  ]),
  // Kitchen tricks
  ...group([
    ['Which tool is made to turn carrots into thin shreds?', 'A grater', 'A spoon', 'A whisk', 'A rolling pin', 'Each little raised hole works like a tiny cutting edge.'],
    ['Which snack do you get when you heat a slice of bread until it’s crisp and golden?', 'Toast', 'Pancakes', 'Pasta', 'Pudding', 'Heat changes the surface of the bread and gives it that toasted smell.'],
    ['Which side of a spoon holds soup without spilling it?', 'The hollow side', 'The round back', 'The handle', 'The edge', 'A ladle is like a spoon with a very deep bowl.'],
    ['A baker wants ten cookies shaped like stars. What can they press into the dough?', 'A cookie cutter', 'A rolling pin', 'A whisk', 'A mixing bowl', 'Cut the stars close together to leave as few scraps as possible.'],
  ], [
    ['A cook folds a round tortilla in half. What shape do you see from above?', 'Semicircle', 'Triangle', 'Square', 'Oval', 'The straight folded edge runs through the middle of the circle.'],
    ['Why do bakers dust a work surface with flour before rolling dough?', 'To stop sticking', 'To add sweetness', 'To make it rise', 'To cool it fast', 'A thin layer of dry flour keeps the damp dough from grabbing the counter.'],
    ['What job does a sieve do when you shake flour through it?', 'Breaks up lumps', 'Makes it sweeter', 'Adds water', 'Melts it', 'Small grains slip through the mesh. Larger lumps stay behind until they break apart.'],
    ['What happens to liquid cream if you shake it in a jar for a very long time?', 'Butter forms', 'It turns to ice', 'It makes sugar', 'It stays the same', 'The fat starts to stick together in clumps, leaving a liquid called buttermilk.'],
  ], [
    ['Which part of a whole egg contains most of its fat?', 'Yolk', 'White', 'Thin inner skin', 'Shell', 'The yellow yolk stores energy for a growing chick.'],
    ['Why can a metal baking tray make a sudden pop in the oven?', 'It changes shape', 'It makes bubbles', 'It grows holes', 'It absorbs steam', 'Parts of the tray can expand at different speeds and the metal can flex with a pop.'],
    ['A cook reaches for a pestle. What other tool goes with it?', 'Mortar', 'Ladle', 'Whisk', 'Sieve', 'The mortar is a sturdy bowl. The pestle does the pounding and grinding.'],
    ['When a cook reduces a sauce in a wide pan, what leaves the pan to make the sauce thicker?', 'Water vapor', 'Fat droplets', 'Salt grains', 'Starch', 'A wide surface gives water plenty of room to escape as vapor.'],
  ]),
  // Number games
  ...group([
    ['Four friends have a pair of skates each. How many skates is that?', '8', '4', '6', '10', 'A pair is two things. Four pairs make eight skates.'],
    ['A game starts at two o’clock and lasts half an hour. When does it end?', 'Half past two', 'Quarter past two', 'Three o’clock', 'Half past three', 'Half of sixty minutes is thirty minutes.'],
    ['You set out three rows of four chairs for a show. How many people can sit down?', '12', '7', '10', '16', 'One row seats four, two rows seat eight and three rows seat twelve.'],
    ['A rabbit hops along stones 2, 4, 6, 8. If it keeps adding two, what comes next?', '10', '9', '11', '12', 'The rabbit is landing only on even numbers.'],
  ], [
    ['What does the little 2 above a number mean when you see 5²?', 'Five times five', 'Five plus two', 'Five times two', 'Five minus two', 'This is called squaring a number. A five-by-five square has 25 little spaces.'],
    ['Eight friends share 56 stickers equally. How many stickers does each get?', '7', '6', '8', '9', 'Eight stacks of seven stickers use all 56.'],
    ['You score 10 points, double your score, then lose 3. What’s left?', '17', '14', '13', '23', 'Double ten first to get twenty. Take away three and you’re at seventeen.'],
    ['A recipe needs three quarters of a cup. How many quarter-cup scoops will do?', '3', '2', '4', '6', 'Four scoops make one full cup. Stop one scoop early for three quarters.'],
  ], [
    ['Which lasts longer than a million seconds?', 'Two weeks', 'One week', 'Ten days', 'Eleven days', 'A million seconds is nearly twelve days. One week has only 604,800 seconds.'],
    ['Roll two ordinary six-sided dice and add the dots. How many different totals are possible?', '11', '6', '12', '36', 'The smallest total is 2 and the largest is 12. Every number in between is possible.'],
    ['Your grandparent talks about “a score of years.” How many years is that?', '20', '10', '12', '50', 'A score means twenty of something. Four score is eighty.'],
    ['How many minutes pass between a quarter to six and ten past six?', '25', '15', '20', '35', 'It takes fifteen minutes to reach six and another ten to reach ten past.'],
  ]),
  // Shape hunt
  ...group([
    ['A snail’s shell curls around and around from the center. Which pattern is that?', 'Spiral', 'Zigzag', 'Stripe', 'Cross', 'A spiral winds around a point. Each turn gets farther from the center.'],
    ['You trace the round rim of a cup. Which shape will be on the paper?', 'Circle', 'Triangle', 'Square', 'Star', 'Every point on the edge is the same distance from the center.'],
    ['What solid shape looks most like a round party hat with a point on top?', 'Cone', 'Cube', 'Sphere', 'Cylinder', 'A cone has a round base and comes to a single point.'],
    ['Which shape has four equal sides and four right angles?', 'Square', 'Circle', 'Triangle', 'Pentagon', 'A square is also a special kind of rectangle.'],
  ], [
    ['Roll a soup can on its side. What solid shape is rolling?', 'Cylinder', 'Sphere', 'Pyramid', 'Cone', 'A cylinder has two matching round ends joined by a curved side.'],
    ['A sign has the same number of sides as a spider has legs. What’s its shape called?', 'Octagon', 'Hexagon', 'Pentagon', 'Triangle', 'The beginning “oct” means eight. An octopus has eight arms.'],
    ['A square is folded neatly from one corner to the opposite corner. What shape do you see?', 'Triangle', 'Rectangle', 'Pentagon', 'Hexagon', 'The crease is a diagonal. It cuts the square into two matching triangles.'],
    ['You turn to face exactly the way you came. How many degrees have you turned?', '180', '45', '90', '360', 'An about-turn is half a full circle.'],
  ], [
    ['A square pyramid has a square base and four triangle sides. How many corners does it have?', '5', '4', '6', '8', 'Four corners sit on the ground and the fifth points up into the air.'],
    ['Three identical cubes touch face to face in a row. How many little square faces are outside?', '14', '12', '16', '18', 'Three cubes have 18 faces. Each of the two joins hides a pair, leaving 14 on the outside.'],
    ['Unroll the paper label from a straight-sided soup can. What flat shape do you get?', 'Rectangle', 'Circle', 'Triangle', 'Semicircle', 'The straight top and bottom edges wrap around the can to make two circles.'],
    ['Which shape can cover a flat floor with no gaps using only matching copies?', 'Regular hexagon', 'Circle', 'Regular pentagon', 'Regular octagon', 'Three regular hexagons can meet at a point. Their angles add to one full turn.'],
  ]),
  // Words at play
  ...group([
    ['Which word rhymes with “moon” in English?', 'Spoon', 'Mouse', 'Snow', 'Mop', 'Moon and spoon have the same sound at the end.'],
    ['Which word can follow “snow” to make the name of a weather event?', 'Storm', 'Coat', 'Cup', 'Spoon', 'A snowstorm brings falling snow and can make it hard to see very far.'],
    ['One foot, two what?', 'Feet', 'Foots', 'Feets', 'Footies', 'Some words change a vowel sound for more than one. Tooth becomes teeth too.'],
    ['Which mark usually belongs at the end of “May I have a turn”?', 'Question mark', 'Comma', 'Apostrophe', 'Hyphen', 'A question mark is a little signal that the speaker wants an answer.'],
  ], [
    ['Change just the first letter of “cake” to make a word for a body of water. Which letter?', 'L', 'M', 'B', 'R', 'Swap C for L and your cake becomes a lake.'],
    ['Which fruit name has two syllables when you say it aloud?', 'Lemon', 'Grape', 'Banana', 'Peach', 'Clap as you say “lem-on.” You get two beats. Try a banana and you’ll get three.'],
    ['Drop the first letter of one of these words to find a tree. Which one?', 'Soak', 'Soap', 'Seat', 'Star', 'Take the S off “soak” and an oak appears.'],
    ['Which word has a letter you write but don’t say at the start?', 'Gnome', 'Goose', 'Glow', 'Gate', 'The G is silent. It does the same trick in “gnaw” and “gnat.”'],
  ], [
    ['Which pair uses exactly the same letters in a different order?', 'Ocean and canoe', 'Smile and smell', 'Stone and stars', 'Earth and there', 'Rearranging every letter of one word into another gives you an anagram.'],
    ['Which word can mean the side of a river or a place that looks after money?', 'Bank', 'Coin', 'Bridge', 'Shore', 'The two meanings make this a good word for a joke about where a fish keeps its savings.'],
    ['Which word becomes a drink when you move the last letter to the front?', 'Eat', 'Book', 'Star', 'Nest', 'Move the T to make “tea.” No letters need to go missing.'],
    ['Read one of these words backward to find a pot for cooking. Which one?', 'Top', 'Cap', 'Tub', 'Tin', 'T-O-P becomes P-O-T. Try the same trick with “tap” and you’ll get “pat”.'],
  ]),
  // Art studio
  ...group([
    ['Which tool can rub out a pencil line?', 'Eraser', 'Ruler', 'Stapler', 'Brush', 'A soft eraser lifts little bits of dark material off the page.'],
    ['What do we call a person who draws pictures for a storybook?', 'Illustrator', 'Conductor', 'Carpenter', 'Dancer', 'An illustrator can sneak little jokes into pictures that the words never mention.'],
    ['Which art material can you squeeze into a ball, then shape into a bowl?', 'Clay', 'Ink', 'Glass', 'String', 'A thumb pushed into a ball of soft clay can start a little pinch pot.'],
    ['Which tool has a handle with bristles for putting colors on paper?', 'Paintbrush', 'Compass', 'Glue stick', 'Ruler', 'A fine point is good for tiny details. A broad brush can paint a whole sky.'],
  ], [
    ['An artist paints a picture of their own face. What’s that kind of picture called?', 'Self-portrait', 'Landscape', 'Still life', 'Mosaic', 'Many artists have used mirrors to sit for their own portraits.'],
    ['A painter rests a canvas on a tall wooden stand. What is the stand called?', 'Easel', 'Palette', 'Frame', 'Loom', 'Some easels fold up so artists can carry them to paint outdoors.'],
    ['What do you call a picture made from lots of little tiles?', 'Mosaic', 'Sketch', 'Watercolor', 'Carving', 'Up close you see separate pieces. Step back and a whole scene can appear.'],
    ['An artist puts paper on a leaf and moves a crayon sideways across it. What shows up?', 'The leaf’s pattern', 'The leaf’s smell', 'A photo of the tree', 'The roots', 'Raised veins press against the paper and pick up more of the crayon.'],
  ], [
    ['An artist dabs paint through holes cut in a sheet to repeat a pattern. What’s the sheet?', 'A stencil', 'A canvas', 'A palette', 'A sketchbook', 'Lift the sheet, move it along and dab again to make a row of matching shapes.'],
    ['What is the empty space around a shape in a picture sometimes called?', 'Negative space', 'Shading', 'A border', 'A horizon', 'Draw two faces looking at each other and the gap might look like a vase.'],
    ['In a drawing, why might the rails of a straight track seem to meet far away?', 'Perspective', 'Symmetry', 'Reflection', 'Texture', 'The point they seem to meet at is called a vanishing point.'],
    ['What does a potter use to bake clay at very high heat until it hardens?', 'Kiln', 'Wheel', 'Loom', 'Press', 'The process is called firing. Some kilns get hot enough inside to glow.'],
  ]),
  // Land and water
  ...group([
    ['Two hills stand with low land between them. What is the low land called?', 'A valley', 'A peak', 'A cliff', 'An island', 'A river often winds along the floor of a valley.'],
    ['A piece of land has water all around it. What is it called?', 'An island', 'A valley', 'A hill', 'A cave', 'An island can be tiny enough for a single tree or big enough for a whole country.'],
    ['A river begins at a spring high in the hills. What do we call its starting point?', 'Source', 'Mouth', 'Bank', 'Bed', 'The other end is the mouth, where the river flows into another body of water.'],
    ['You’re building a sandcastle. Which sand is easiest to shape into towers?', 'Damp sand', 'Bone-dry sand', 'Sand under waves', 'Watery sand soup', 'A little water forms tiny bridges between grains, helping them stick together.'],
  ], [
    ['A river bends sharply. On which side does the faster current usually wear away the bank?', 'The outside', 'The inside', 'Both equally', 'Neither side', 'The slower water inside the bend often drops sand or gravel.'],
    ['A park map shows little blue tents and green trees. What explains the symbols?', 'The key', 'The scale', 'The date', 'The compass', 'A map key is also called a legend. It can tell you where to camp or find a trail.'],
    ['What happens to the size of rocks when a river tumbles them together for a long time?', 'They wear smaller', 'They grow bigger', 'They turn into gas', 'They stop moving', 'After enough bumps, sharp corners can become smooth and rounded.'],
    ['What do you call a stone spike that grows up from the floor of a cave?', 'Stalagmite', 'Glacier', 'Stalactite', 'Iceberg', 'Tiny drops leave minerals behind. The matching shape on the ceiling is a stalactite.'],
  ], [
    ['Which ocean would you cross sailing east from Madagascar to Australia?', 'Indian Ocean', 'Atlantic Ocean', 'Pacific Ocean', 'Arctic Ocean', 'Madagascar sits off Africa’s east coast, across the Indian Ocean from Australia.'],
    ['Why can a dry desert cool down fast after sunset?', 'Few clouds overhead', 'Sand turns to ice', 'Earth stops turning', 'Wind always stops', 'Dry air and clear skies let heat escape from the ground quickly after dark.'],
    ['On a hiking map, lines of equal height bunch close together. What lies ahead?', 'A steep slope', 'Flat ground', 'A wide river', 'A dense forest', 'When contour lines crowd together, the height changes a lot in a short distance.'],
    ['Which point on Earth lets you travel south no matter which way you start walking?', 'The North Pole', 'The South Pole', 'The equator', 'A mountain summit', 'Every route directly away from the North Pole starts by taking you south.'],
  ]),
  // Around the globe
  ...group([
    ['Which country has a flag with 50 white stars on a blue patch?', 'United States', 'Spain', 'Japan', 'Brazil', 'Each star stands for one state. The stripes stand for the original thirteen colonies.'],
    ['Which of these countries is an island in the North Atlantic?', 'Iceland', 'Austria', 'Mexico', 'Germany', 'Iceland sits between Greenland and Europe. It has both glaciers and volcanoes.'],
    ['Which country is home to wild koalas?', 'Australia', 'Mexico', 'India', 'Italy', 'Most of a koala’s meals are leaves from eucalyptus trees.'],
    ['Which continent would you visit to see wild giraffes in their natural home?', 'Africa', 'Europe', 'North America', 'South America', 'Different kinds of giraffe live in grassy areas and open woodlands across Africa.'],
  ], [
    ['What sea touches the coastlines of Lithuania, Latvia and Estonia?', 'Baltic Sea', 'Black Sea', 'Red Sea', 'North Sea', 'All three countries are called the Baltic states.'],
    ['Which stripe goes between yellow and red on Lithuania’s flag?', 'Green', 'Blue', 'White', 'Black', 'The order from top to bottom is yellow, green, red.'],
    ['Which continent would you be on if you visited the Amazon rainforest?', 'South America', 'Africa', 'Asia', 'Europe', 'The rainforest stretches across several countries, with its largest share in Brazil.'],
    ['What side of the road do drivers normally use in the UK, Japan and Australia?', 'The left', 'The right', 'The center', 'Either side', 'In all three countries the driver usually sits on the right side of the car.'],
  ], [
    ['The island of Hispaniola is shared by Haiti and which other country?', 'Dominican Republic', 'Cuba', 'Jamaica', 'Barbados', 'Haiti is on the west side of this Caribbean island and the Dominican Republic is on the east.'],
    ['Which mountain range forms a natural border between Europe and Asia in Russia?', 'Urals', 'Andes', 'Alps', 'Himalayas', 'The mountain chain runs roughly north to south.'],
    ['Which stretch of water would you cross on a ferry from Dover to Calais?', 'English Channel', 'Irish Sea', 'Baltic Sea', 'Black Sea', 'A rail tunnel runs under the seabed so you can also make the crossing by train.'],
    ['Which country has both an Atlantic coast and a Mediterranean coast?', 'Morocco', 'Italy', 'Greece', 'Egypt', 'Morocco’s two coasts meet near the Strait of Gibraltar.'],
  ]),
  // Time travelers
  ...group([
    ['What did a knight wear to protect their hands in battle?', 'Metal gloves', 'Riding boots', 'A shiny helmet', 'A long cloak', 'Armored gloves were called gauntlets. The fingers could bend to grip a sword.'],
    ['Before phones, which bird could fly home carrying a tiny message?', 'A homing pigeon', 'A penguin', 'A peacock', 'An ostrich', 'A note could travel in a tiny tube on the bird’s leg, all the way back to its loft.'],
    ['Which of these animals lived millions of years before the first people?', 'T. rex', 'African elephant', 'Polar bear', 'House cat', 'The last T. rex lived about 66 million years ago. Birds are its distant dinosaur relatives.'],
    ['What could a knight lift on a helmet to show their face?', 'A visor', 'A shield', 'A belt', 'A saddle', 'Small openings in the visor let the knight see when it was down.'],
  ], [
    ['Which part of an old castle could be raised to stop people crossing a moat?', 'Drawbridge', 'Tower', 'Chimney', 'Throne', 'Chains or ropes could lift the bridge over the water.'],
    ['In ancient Rome, a student could scratch a note into a wax tablet using what?', 'A pointed stylus', 'A ballpoint pen', 'A chalk eraser', 'A rubber stamp', 'The flat end of a stylus could smooth the wax again, ready for a new message.'],
    ['Before printed books, who might spend months copying a book by hand?', 'A scribe', 'A mason', 'A sailor', 'A blacksmith', 'Some books had colorful little paintings and shining bits of gold in the margins.'],
    ['Which kind of ship could Viking sailors power with both wind and oars?', 'Longship', 'Submarine', 'Steamboat', 'Canoe', 'A longship could travel across open sea and up shallow rivers.'],
  ], [
    ['A miller used a waterwheel to turn heavy stones. What did a grain mill make?', 'Flour', 'Cloth', 'Paper', 'Bricks', 'Water powered the wheel. The great stones inside crushed grain into powder.'],
    ['How did a town lamplighter reach high street lights while standing on the ground?', 'A long pole', 'A short ladder', 'A wooden cart', 'A looking glass', 'Before electric lighting, many lamps had to be lit by hand every evening.'],
    ['What did the first practical mechanical clocks often use to provide power?', 'Falling weights', 'Batteries', 'Wind turbines', 'Sunlight', 'A slowly dropping weight turned gears. Winding the clock raised it again.'],
    ['What moved across the marked face of a sundial to tell people the time?', 'A shadow', 'A wooden hand', 'A stream of sand', 'A compass needle', 'A raised piece casts the shadow. Its position changes as the Sun crosses the sky.'],
  ]),
  // Games outside
  ...group([
    ['What does a swimmer wear over the eyes to see underwater?', 'Goggles', 'A swim cap', 'Flippers', 'A snorkel', 'The goggles trap a little pocket of air in front of each eye.'],
    ['On a bike, which part do you push around with your feet?', 'Pedals', 'Handlebars', 'Saddle', 'Bell', 'The pedals can turn a chain that drives the back wheel.'],
    ['What do you aim to knock down in bowling?', 'Pins', 'Hoops', 'Nets', 'Bats', 'In tenpin bowling the pins start in a triangle with four rows.'],
    ['Which part of a football goal catches the ball when it goes in?', 'Net', 'Crossbar', 'Post', 'Corner flag', 'The ball has to cross the entire goal line between the posts and under the bar to count.'],
  ], [
    ['In baseball, a point for getting all the way around the bases is called what?', 'A run', 'A try', 'A goal', 'A strike', 'A runner has to touch each base and make it back to home plate.'],
    ['In a tennis game, what comes right after a score of fifteen for the same player?', 'Thirty', 'Twenty', 'Forty', 'Fifty', 'The usual points go love, fifteen, thirty, forty and then game if you’re far enough ahead.'],
    ['A football player wears a band high on one arm. What role does it usually show?', 'Team captain', 'Goalkeeper', 'Substitute', 'Top scorer', 'If the captain leaves the pitch, the armband can pass to a teammate.'],
    ['What happens if a long jumper takes off with a toe over the line?', 'A foul', 'A bonus jump', 'An extra meter', 'A shorter runway', 'The jump won’t count. Athletes try to get as close to the line as possible.'],
  ], [
    ['What shape is the end of a badminton shuttlecock that hits the racket first?', 'Rounded', 'Pointed', 'Flat and square', 'A hollow ring', 'A layer of feathers or a synthetic skirt makes the heavier nose turn forward in flight.'],
    ['How many times must a table tennis ball bounce on the server’s side during a legal serve?', 'Once', 'Twice', 'Three times', 'Never', 'The ball touches the server’s side, crosses the net and then touches the other side.'],
    ['In a standard pool relay, what lets the next swimmer leave the starting block?', 'A teammate’s touch', 'A flag wave', 'The starting horn', 'A raised hand', 'The incoming swimmer must touch the wall before the next swimmer’s feet leave the block.'],
    ['Why are there little dents all over a golf ball?', 'To reduce air drag', 'To hold grass', 'To make it heavier', 'To keep it wet', 'The dimples change how air flows around the ball, helping it fly farther.'],
  ]),
  // Wheels and wings
  ...group([
    ['Which vehicle follows metal rails and can pull a long line of cars?', 'Train', 'Truck', 'Ferry', 'Bus', 'The wheels have a raised edge that helps keep them on the rails.'],
    ['Which machine can lift straight up using a big spinning rotor overhead?', 'Helicopter', 'Glider', 'Sailboat', 'Tram', 'Changing the angle of the spinning blades helps the pilot climb or come down.'],
    ['What part of a boat is raised up a mast to catch the wind?', 'Sail', 'Anchor', 'Rudder', 'Keel', 'A sail can act a bit like a wing standing on its side.'],
    ['What does a driver turn to guide a car around a bend?', 'Steering wheel', 'Speedometer', 'Seat belt', 'Fuel cap', 'In most cars it’s the front wheels that turn to change direction.'],
  ], [
    ['The chain slips off a bike with no motor. What happens when you try to pedal?', 'No push to the wheel', 'The brakes lock', 'The seat drops', 'The front tire lifts', 'The chain normally carries the power from your legs to the back wheel.'],
    ['Why do airplane passengers wear seat belts even while flying high above the ground?', 'Sudden bumps', 'Loud engines', 'Extra sunlight', 'Cold air', 'Rough air can toss you up out of your seat, even when the sky looks clear.'],
    ['What helps a submarine sink when the crew wants to dive?', 'Flooding its tanks', 'Filling tires', 'Unrolling sails', 'Heating the deck', 'The same tanks can fill with air to help the submarine rise again.'],
    ['The car ahead flashes its left turn signal. What does the driver plan to do?', 'Move left', 'Reverse', 'Park on the right', 'Speed up', 'The signal gives you a clue. The driver might turn a corner or change lanes.'],
  ], [
    ['What do the upright tips on many airplane wings help reduce?', 'Drag', 'The plane’s weight', 'Cabin noise only', 'Gravity', 'These winglets help cut energy lost to swirling air near the wing tips.'],
    ['Which part of an electric train reaches up to touch the power wire?', 'Pantograph', 'Coupler', 'Axle', 'Piston', 'A spring or air pressure helps keep the top of the frame against the wire.'],
    ['Why does a big truck often have two tires next to each other on one end of an axle?', 'To share the load', 'To steer sideways', 'To measure speed', 'To help it float', 'More tires can carry the weight of the truck and its cargo without overloading each tire.'],
    ['What lets a canal boat go uphill without leaving the water?', 'A lock', 'A rudder', 'A wider sail', 'A propeller', 'Gates close around the boat and water flows in to lift it like an elevator.'],
  ]),
  // Handy inventions
  ...group([
    ['Which part of a pair of scissors do your fingers usually go through?', 'Handle loops', 'Blade tips', 'The screw', 'The sharp edges', 'A little turn at the middle lets the two blades slide past each other to cut.'],
    ['Which tool has a row of teeth but never bites your hair for real?', 'A comb', 'A brush', 'A mirror', 'A towel', 'Wide spaces between the teeth can help separate bigger tangles.'],
    ['A little disk sewn to a coat slips through a slit to close it. What is it?', 'Button', 'Bow', 'Pocket', 'Patch', 'The slit has a name of its own. It’s a buttonhole.'],
    ['Which of these keeps four fingers in one pocket and a thumb in another?', 'A mitten', 'A glove', 'A scarf', 'A sock', 'In a mitten your fingers can share some warmth.'],
  ], [
    ['Why does a fan feel so good on damp skin?', 'Sweat dries faster', 'It makes ice', 'It blocks sunlight', 'It sprays water', 'Evaporating sweat takes heat away from your skin.'],
    ['Why do people put a coaster under a cold glass?', 'Protect the table', 'Warm the drink', 'Keep out flies', 'Make it fizz', 'Water can collect on the outside of a cold glass and leave a ring on the table.'],
    ['Which way do you turn a normal screw-top jam lid to open it, looking down from above?', 'Counterclockwise', 'Clockwise', 'End over end', 'Straight up', 'Think “lefty loosey.” The far edge of the lid moves to your left.'],
    ['Which tool helps a builder check that a shelf sits flat from left to right?', 'Spirit level', 'Tape measure', 'Hammer', 'Saw', 'A little bubble moves between two marks when the shelf is level.'],
  ], [
    ['Peel the flat top layer off a cardboard shipping box. What shape is the layer inside?', 'Waves', 'Little cubes', 'Flat circles', 'Tiny spirals', 'The wavy paper in corrugated cardboard helps make a light box strong.'],
    ['What does the right key line up inside a pin tumbler lock?', 'Gaps between pins', 'Holes in gears', 'Ends of springs', 'Tips of screws', 'The key lifts each stack just enough to let the middle part of the lock turn.'],
    ['What do the fuzzy layers of a thick wool sweater trap to keep you warm?', 'Pockets of air', 'Beams of light', 'Static electricity', 'Drops of water', 'Still air is a poor conductor of heat, so less of your warmth escapes.'],
    ['What metal makes the tiny wire glow in a traditional incandescent light bulb?', 'Tungsten', 'Copper', 'Aluminum', 'Silver', 'Tungsten can get hot enough to glow brightly without melting.'],
  ]),
  // Story time
  ...group([
    ['In the old fable, which slow animal beats a hare in a race?', 'Tortoise', 'Snail', 'Sloth', 'Worm', 'The hare stops for a nap. The tortoise keeps moving.'],
    ['In the tale of the three little pigs, which house stands up to the wolf’s puffing?', 'Brick house', 'Straw house', 'Stick house', 'Paper house', 'The third pig spends more time building but has a much stronger home.'],
    ['What grows when Jack plants the magic beans in the old fairy tale?', 'A giant beanstalk', 'A pumpkin', 'A rose bush', 'A tiny tree', 'The plant grows so high that Jack can climb up into the sky.'],
    ['Goldilocks tastes three bowls of food in the bears’ house. What’s in them?', 'Porridge', 'Apple pie', 'Soup', 'Fruit salad', 'One bowl is too hot, one too cold and one just right.'],
  ], [
    ['Which part of a book lists chapters and the pages where they begin?', 'Table of contents', 'Glossary', 'Cover', 'Reading list', 'The chapter names can give you a peek at what’s ahead.'],
    ['Which marks go around the words a person says in many English storybooks?', 'Quotation marks', 'Commas', 'Hyphens', 'Asterisks', 'In “Let’s play,” said Mia, you can spot exactly which words Mia said.'],
    ['An actor has forgotten what to say. Where in the script should they look?', 'Their dialogue', 'The title', 'The page number', 'The cast list', 'A script usually puts the character’s name before the words they say.'],
    ['“The angry sky frowned.” What’s the name for giving the sky human feelings?', 'Personification', 'Translation', 'Alliteration', 'Rhyming', 'In stories, even a lonely umbrella or a proud old tree can be given human feelings.'],
  ], [
    ['In Aesop’s story, a thirsty crow has a little water in a tall jug. How does it get a drink?', 'Adds pebbles', 'Adds leaves', 'Breaks the jug', 'Tips it into sand', 'Each pebble takes up space and raises the water until the crow can reach it.'],
    ['Where do you look in a nonfiction book for an alphabetized list of subjects and page numbers?', 'Index', 'Front cover', 'Preface', 'Dedication', 'An index can help you jump straight to every page about a single topic.'],
    ['A story drops a hint about what will happen later. What’s the writing trick called?', 'Foreshadowing', 'A flashback', 'A footnote', 'A simile', 'That tiny crack in the ice on page one might warn you about the skating race on page ten.'],
    ['Which of these is a collection of poems or stories by different writers?', 'Anthology', 'Biography', 'Diary', 'Atlas', 'The word goes back to a Greek idea of gathering flowers into a collection.'],
  ]),
  // Calendars and celebrations
  ...group([
    ['You’re making a paper chain for a party. What do you link together?', 'Loops', 'Flat squares', 'Paper boats', 'Paper fans', 'Pass a strip through the last loop, join its ends and your chain grows longer.'],
    ['What do people often shout as December 31 turns into January 1?', 'Happy New Year!', 'Happy birthday!', 'Trick or treat!', 'Good morning!', 'A countdown helps a whole crowd shout together when the clock strikes midnight.'],
    ['What do we call a line of bands and floats moving down a street for a celebration?', 'Parade', 'Picnic', 'Concert', 'Race', 'Look for the floats. They’re often decorated platforms built on wheels.'],
    ['What month comes right after September?', 'October', 'August', 'June', 'November', 'October has 31 days. September has 30.'],
  ], [
    ['Which month gains a day in a leap year?', 'February', 'January', 'June', 'December', 'In a leap year, the calendar includes February 29.'],
    ['What do you call a celebration that happens on the same date each year as a special event?', 'Anniversary', 'Rehearsal', 'Countdown', 'Invitation', 'An anniversary can mark a first day at school, a wedding or even the start of a club.'],
    ['Which month brings Earth Day, a celebration of our planet?', 'April', 'July', 'October', 'December', 'People celebrate on April 22. Some communities plant trees or clear litter together.'],
    ['Which holiday marks the end of Ramadan for Muslims?', 'Eid al-Fitr', 'Diwali', 'Hanukkah', 'Easter', 'Its name means the festival of breaking the fast.'],
  ], [
    ['Which festival is known for little oil lamps called diyas?', 'Diwali', 'Holi', 'Carnival', 'New Year’s Eve', 'Many families light rows of lamps during the festival of lights.'],
    ['A Hanukkah lamp holds nine lights for eight nights. What’s the extra one for?', 'Lighting the others', 'Telling the time', 'Marking a birthday', 'Saving for later', 'It’s called the shamash, or helper light.'],
    ['In Japan, what do people traditionally write wishes on during the Tanabata festival?', 'Strips of paper', 'Clay pots', 'Stones', 'Wooden spoons', 'The wishes are often tied to bamboo branches.'],
    ['The year 2100 skips a leap day. Which year gets the next February 29?', '2104', '2101', '2102', '2108', 'Century years need to divide evenly by 400. After 2100 the usual four-year pattern resumes.'],
  ]),
]
