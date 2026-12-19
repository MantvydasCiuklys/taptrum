// The first option is correct here. gradedQuiz assigns its slot before the room shuffle.
const set = (difficulty, rows) => rows.map(row => ['Odd but true', difficulty, ...row])

export const oddButTrue = [
  // Animal antics
  ...set('easy', [
    ["Which wild animals regularly soak in the hot-spring pool at Jigokudani in Japan?", "Snow monkeys", "Red pandas", "River otters", "Sika deer", "The bathers are wild Japanese macaques. They can soak together while snow falls around them."],
    ["A rock hyrax climbs cliffs with built-in suction pads. Where are they?", "Under its feet", "On its belly", "Along its tail", "Inside its ears", "The middle of each rubbery pad can lift to create a suction-cup effect."],
    ["An Egyptian vulture wants to open an ostrich egg. What might it use as a hammer?", "A small stone", "A short stick", "A snail shell", "A dry bone", "The bird grips its tool in its beak and throws it at the shell, sometimes over and over."],
    ["What does a flying snake do to its body to glide between trees?", "Flattens it", "Rolls into a hoop", "Puffs up like a ball", "Turns rigid", "It can spread to roughly twice its usual width and wiggles through the air."],
  ]),
  ...set('medium', [
    ["Where does a male leafy sea dragon carry its partner’s eggs until they hatch?", "Under his tail", "Inside his mouth", "In a belly pouch", "Between his gills", "His cousin the seahorse has a pouch. This dad grows a special patch for the eggs instead."],
    ["Where on its long beak does a kiwi bird have its nostrils?", "At the tip", "Near the eyes", "Halfway down", "Inside the hinge", "A kiwi can sniff out a meal beneath the soil before it ever sees it."],
    ["A Pacific barreleye fish looks through a transparent dome. What is the dome part of?", "Its head", "Its tail fin", "A jellyfish", "A bubble nest", "Inside that fluid-filled canopy, green eyes can turn to look up or forward."],
    ["How does Africa’s long-legged secretary bird sometimes stun a snake?", "Stomps on it", "Drops stones on it", "Spits at its eyes", "Wraps it in grass", "The bird hunts on foot and can even tackle venomous snakes."],
  ]),
  ...set('hard', [
    ["Which feature of the night sky helps some South African dung beetles roll straight?", "The Milky Way", "Orion’s Belt", "The Southern Cross", "The planet Venus", "Researchers took the beetles to a planetarium in Johannesburg to test their navigation."],
    ["An Amazonian hoatzin chick tumbles into a river. What helps it climb back to its nest?", "Claws on its wings", "A gripping tail", "Hooks on its beak", "Sticky toe pads", "It can dive and swim away from danger before scrambling back into the branches."],
    ["What trick can a hagfish use to strip excess slime off its own body?", "Tie itself in a knot", "Shed a layer of skin", "Spin like a drill", "Inflate its belly", "It slides the loop from head to tail, squeezing the slime off as it goes."],
    ["Which bird can have a bill longer than the rest of its body, excluding its tail?", "A hummingbird", "A pelican", "A toucan", "A spoonbill", "The sword-billed species reaches nectar deep inside long, tube-shaped flowers."],
  ]),
  // Plants with a twist
  ...set('easy', [
    ["A succulent called Lithops can hide in plain sight. What does it look like?", "A pebble", "A snail shell", "A fallen twig", "A dried mushroom", "Its camouflage gets much less convincing when a bright, daisy-like flower pops out."],
    ["Which part of a rainbow eucalyptus looks as if someone spilled paint down it?", "Its bark", "Its seed pods", "Its roots", "Its flower buds", "Strips peel off to reveal streaks of green, red, orange and even purplish brown."],
    ["What shape does a resurrection plant from the Chihuahuan Desert curl into as it dries?", "A tight ball", "A wide fan", "A flat disc", "A tall cone", "When water returns, the dry-looking stems unfurl again."],
    ["How does the sandbox tree launch its seeds when the fruit is ripe?", "It explodes", "It shoots out sap", "It grows wings", "It floats away", "The blast earned this tropical giant another name, the dynamite tree."],
  ]),
  ...set('medium', [
    ["What helps wild marimo algae keep their shape like little green tennis balls?", "Rolling in waves", "Nibbles from fish", "Ice pressing down", "Snails trimming them", "The gentle tumble also washes dead material off their surface."],
    ["India’s Great Banyan has kept growing since 1925 without which part?", "Its main trunk", "Any leaves", "Any bark", "Any roots", "Roots drop from its branches and reach the ground, making one tree look like a small forest."],
    ["Which part of a tropical kapok tree has been used to stuff life jackets?", "Silky seed fluff", "Spongy roots", "Rubbery bark", "Hollow leaf stalks", "The fibers that helped keep swimmers afloat also help the tree’s seeds ride the wind."],
    ["Which tiny visitor delivers pollen to Joshua tree flowers and leaves its eggs behind?", "A moth", "An ant", "A beetle", "A wasp", "The young hatch just in time to eat a share of the seeds their mother helped create."],
  ]),
  ...set('hard', [
    ["How many permanent foliage leaves does the desert plant Welwitschia grow in its lifetime?", "Two", "Six", "Twelve", "Forty", "They keep growing for years and fray into ribbons that can look like a whole tangle of leaves."],
    ["Pick a fossil log in Arizona’s Petrified Forest. Which mineral makes up almost all of it?", "Quartz", "Calcite", "Gypsum", "Graphite", "Dissolved silica from volcanic ash soaked into the ancient wood and crystallized."],
    ["The world’s biggest seed grows on the coco de mer. What sort of plant is that?", "A palm", "A vine", "A pine", "A water lily", "A single seed can weigh up to 25 kilos and measure half a meter long."],
    ["What did Australian crews install to protect rare Wollemi pines from the 2019–20 fires?", "An irrigation system", "A glass roof", "Reflective mirrors", "Underground heaters", "Specialist firefighters protected the same wild population first discovered in 1994."],
  ]),
  // Earth puts on a show
  ...set('easy', [
    ["In Meghalaya, India, people can grow a bridge. Which tree parts do they guide across streams?", "Roots", "Flower stems", "Thorns", "Leaf stalks", "As the rubber fig grows, the crossing can get stronger over the years."],
    ["You find hollow rolls of snow in a flat, empty field. What can roll them up naturally?", "Wind", "Moonlight", "Frost on grass", "Underground heat", "The fragile first layers can fall away, leaving something like a giant snow doughnut."],
    ["What is the “Old Man” that has bobbed upright in Oregon’s Crater Lake for over a century?", "A tree trunk", "A boat mast", "A fishing buoy", "A stone statue", "The whole thing is about nine meters long, with most of it below the surface."],
    ["At Brazil’s Meeting of Waters, what makes the boundary between two flowing rivers so clear?", "Different colors", "A floating hedge", "A line of rocks", "Rows of buoys", "The dark and sandy streams differ in speed and temperature. They stay separate for kilometers."],
  ]),
  ...set('medium', [
    ["Venezuela’s “Lighthouse of Maracaibo” is a natural light show. What makes it flash?", "Lightning", "Glowing plankton", "An erupting volcano", "Distant gas flares", "Storms over the lake can light up the sky on well over a hundred nights a year."],
    ["What fuels the little fire behind New York’s Eternal Flame Falls?", "Natural gas", "Oil from tree roots", "Buried coal", "Volcanic lava", "Its name makes quite a promise. The flame sometimes goes out and needs relighting."],
    ["What paints the bright bands around Yellowstone’s Grand Prismatic Spring?", "Heat-loving microbes", "Layers of pollen", "Powdered minerals", "Tiny crustaceans", "Water temperature helps determine which colors show up in the living mats."],
    ["What burns bright blue around the cracks at Indonesia’s Ijen volcano?", "Sulfur-rich gas", "Copper-rich lava", "Oil droplets", "Ancient tree resin", "The gas can escape from cracks at temperatures as high as 600°C."],
  ]),
  ...set('hard', [
    ["Which metal gives Antarctica’s Blood Falls its rusty color?", "Iron", "Copper", "Zinc", "Silver", "The glacier leaks intensely salty water through cracks in the ice."],
    ["Mexico’s Cave of the Crystals holds crystals over ten meters long. What are they made of?", "Gypsum", "Salt", "Ice", "Amethyst", "The cave can reach 58°C, with humidity close to 100 percent."],
    ["What can build up when particles of ash collide inside an erupting volcano’s plume?", "Static electricity", "A magnetic pole", "Radioactive heat", "A sonic boom", "The result can be a lightning storm inside an ash cloud. Ice particles can join in too."],
    ["In a “singing dune,” which movement can set off a loud boom?", "Sand sliding downhill", "Water rising below", "Roots spreading out", "Rocks cracking open", "Other musical sands squeak under footsteps. Grain size and moisture affect the show."],
  ]),
  // The things we send into space
  ...set('easy', [
    ["On its first landing anniversary, which tune did the Curiosity rover play on Mars?", "Happy Birthday", "Twinkle Twinkle", "Moon River", "Here Comes the Sun", "The tiny concert happened in 2013, one Earth year after the rover touched down."],
    ["What lunch did astronaut John Young sneak into orbit in a spacesuit pocket on Gemini 3?", "A sandwich", "A pizza slice", "A hot dog", "A boiled egg", "It was corned beef. In zero gravity, a few loose crumbs could get into the electronics."],
    ["Ingenuity flew on Mars with a scrap from the Wright brothers’ first plane. What was it?", "Wing fabric", "A wooden wheel", "A glass gauge", "A metal pedal", "The 1903 souvenir was wrapped around a cable beneath the helicopter’s solar panel."],
    ["What makes the dwarf planet Haumea bulge out like a rugby ball?", "Its fast spin", "A giant ocean wave", "A thick cloud belt", "A swarm of comets", "An entire day on Haumea lasts about four Earth hours."],
  ]),
  ...set('medium', [
    ["Over ten million names rode to Mars on Perseverance. Where did NASA fit them all?", "Three tiny chips", "One long scroll", "A stack of coins", "A folded foil flag", "An electron beam etched the names onto silicon pieces about the size of fingernails."],
    ["What did Apollo 14 take around the Moon that later sprouted back on Earth?", "Tree seeds", "Tulip bulbs", "Potatoes", "Wheat grains", "Stuart Roosa, a former forest firefighter, packed hundreds of them in his personal kit."],
    ["On Gemini 6A, what tiny instrument played “Jingle Bells” in orbit alongside real bells?", "A harmonica", "A ukulele", "A kazoo", "A recorder", "The instrument had just eight notes and went by the name “Little Lady.”"],
    ["Three tiny figures rode NASA’s Juno probe to Jupiter. Which toy line were they from?", "LEGO", "Playmobil", "Barbie", "Hot Wheels", "Galileo and two Roman gods made the trip in aluminum versions of the toys."],
  ]),
  ...set('hard', [
    ["Which planet has a family of moons with names borrowed from Shakespeare’s plays?", "Uranus", "Saturn", "Jupiter", "Neptune", "The astronomers also borrowed names from poems by Alexander Pope."],
    ["From a spot on Pluto where you can see its moon Charon, what does Charon do all day?", "Stays in one spot", "Rises twice", "Loops in a circle", "Sets before dawn", "The two worlds always turn the same faces toward each other."],
    ["Jets from Saturn’s moon Enceladus help build which feature of the planet?", "One of its rings", "A giant storm", "Its magnetic field", "A dark cloud belt", "The spray of ice particles spreads out along the moon’s orbit to make the E ring."],
    ["Which rock song is on the Golden Records launched aboard both Voyager probes?", "Johnny B. Goode", "Blue Suede Shoes", "Rock Around the Clock", "Tutti Frutti", "Chuck Berry shares that interstellar playlist with whale songs and thunder."],
  ]),
  // Before they were famous
  ...set('easy', [
    ["After a snowy trolley ride, Mary Anderson designed a rubber blade for what job?", "Clearing a windshield", "Cleaning the rails", "Scraping pavements", "Sealing a doorway", "The driver could operate the blade with a lever while staying inside."],
    ["In 1999, Japan’s NTT Docomo unveiled 176 tiny pictures for phones and pagers. What were they?", "Emoji", "Photo filters", "QR codes", "Video thumbnails", "The set included weather symbols, facial expressions and a heart."],
    ["Whose nickname inspired the name Bluetooth for wireless gadgets?", "A Danish king", "A ship’s doctor", "A jazz singer", "A comic book pirate", "Its logo merges two runes for the initials of Harald Bluetooth."],
    ["A NASA engineer’s toy hit stores as the Power Drencher. What did it become?", "The Super Soaker", "The Frisbee", "The Hula Hoop", "The Slinky", "Its inventor, Lonnie Johnson, also worked on the Galileo mission to Jupiter."],
  ]),
  ...set('medium', [
    ["Before kids sculpted with it, Play-Doh was sold to clean what?", "Wallpaper", "Shoes", "Oven doors", "Silverware", "The cleaner got a second career in Cincinnati schools in the 1950s."],
    ["The original 1924 Kleenex ads suggested wiping away what?", "Cold cream", "Printer ink", "Furniture polish", "Shaving foam", "Its new life as a disposable handkerchief came later."],
    ["Worried about a $15 debt, Walter Hunt twisted some wire into which useful fastener?", "A safety pin", "A coat hanger", "A paper clip", "A belt buckle", "A loop in the wire acts as a spring, and a little clasp covers the point."],
    ["In 1982, what did Scott Fahlman suggest the sideways smile :-) should mark online?", "Jokes", "Urgent notices", "Job offers", "Complaints", "The sideways smile appeared on a Carnegie Mellon University bulletin board in September 1982."],
  ]),
  ...set('hard', [
    ["Willis Carrier’s early air-conditioning system tackled humidity in which workplace?", "A printing plant", "A chocolate factory", "A steam laundry", "A textile mill", "His later spray system got a grand title, “Apparatus for Treating Air.”"],
    ["Movie star Hedy Lamarr helped protect radio signals sent to which underwater weapons?", "Torpedoes", "Depth charges", "Sea mines", "Harpoons", "She and composer George Antheil came up with a way to switch radio frequencies in a flash."],
    ["The name Frisbee was inspired by a company that sold what?", "Pies", "Hubcaps", "Tin plates", "Hats", "Yale students borrowed the bakery’s name. One early flying disc was sold as the Pluto Platter."],
    ["Before mattresses, a NASA contract helped develop memory foam to make what safer?", "Aircraft cushions", "Diving helmets", "Running shoes", "Car dashboards", "The project at NASA’s Ames Research Center dates to 1966."],
  ]),
  // Offbeat competitions
  ...set('easy', [
    ["What can end a chessboxing match besides a knockout in the ring?", "Checkmate", "A pin to the mat", "A bull’s-eye", "A tug of war", "Between boxing rounds the fighters sit down to play blitz chess."],
    ["In the equestrian-inspired sport of hobby horsing, what do riders take over the jumps?", "A stick horse", "A rocking horse", "A wooden saddle", "A tiny bicycle", "Competitors can also perform dressage routines, doing the footwork themselves."],
    ["At an Oregon regatta, costumed racers use which giant crop as a boat?", "Pumpkins", "Watermelons", "Cabbages", "Mushrooms", "Tualatin has hosted the races since 2004. The festival even has bowling with the same crop."],
    ["In the water sport nicknamed Octopush, where do players push the puck?", "Along a pool floor", "Under a diving board", "Along a lane rope", "Across a floating mat", "Underwater hockey players use a short stick in one hand and come up for air."],
  ]),
  ...set('medium', [
    ["At the World Bog Snorkelling Championships in Wales, what propels racers down a muddy trench?", "Flippers", "Small paddles", "A tow rope", "Hand fins", "The course is two lengths of a peat bog trench. Ordinary swimming strokes are out."],
    ["Why did tennis officials introduce bright yellow balls in 1972?", "Easier to see on TV", "Less glare at noon", "A sponsor’s colors", "Easier to recycle", "Earlier balls were usually white, though black was also an option."],
    ["In Japan’s winter sport of yukigassen, what do rival teams throw at each other?", "Snowballs", "Wool hats", "Rubber rings", "Pine cones", "Seven players per side compete to capture a flag or knock every opponent out of play."],
    ["At the World Gurning Championship, what do people stick their heads through to pull faces?", "A horse collar", "A tennis racket", "A picture frame", "A bicycle tire", "The contest is part of Egremont Crab Fair. The frame even has its own local name, a braffin."],
  ]),
  ...set('hard', [
    ["Which country gave the world competitive mobile phone throwing in 2000?", "Finland", "Japan", "Canada", "South Korea", "In some versions, how you throw counts as well as how far the phone goes."],
    ["Contestants in an unusual sport vibrate the ground with tools. What are they trying to attract?", "Earthworms", "Field mice", "Mole crickets", "Burrowing frogs", "One method involves rubbing a metal strip against a wooden stake to send vibrations into the soil."],
    ["What is the traditional ball woven from in sepak takraw, a sport like volleyball with feet?", "Rattan", "Horsehair", "Cotton cord", "Dried seaweed", "Modern balls can be synthetic. Players can also use their shoulders to keep a rally alive."],
    ["Where did Shizo Kanakuri return in 1967 to finish the Olympic marathon he began in 1912?", "Stockholm", "Paris", "London", "Amsterdam", "Counting the break, his unofficial time was more than 54 years."],
  ]),
  // Gatherings around the world
  ...set('easy', [
    ["Lithuanian families hang geometric “gardens” called sodai over tables. What are they made of?", "Straw", "Glass beads", "Bird feathers", "Paper money", "Rye stalks are a favorite. A garden might hang over a baby’s cradle to wish them happiness."],
    ["In Inakadate, Japan, huge pictures appear in farm fields. What supplies the colors?", "Different rice plants", "Painted pumpkins", "Rows of umbrellas", "Colored floodlights", "The village began making its outdoor gallery in 1993 by planting different varieties."],
    ["What goes up in flames after a torchlit procession at Lerwick’s Up Helly Aa in Scotland?", "A replica Viking ship", "A giant straw hat", "A wooden windmill", "A wall of barrels", "The fire festival takes place on the last Tuesday of January in the Shetland Islands."],
    ["What kind of mythical creature gives its name to a Chinese festival with boat races?", "A dragon", "A mermaid", "A giant", "A unicorn", "Rice dumplings are a festival favorite. Celebrations can also include shooting at willows."],
  ]),
  ...set('medium', [
    ["What noisy items help Kurenti visitors chase evil away in Slovenia?", "Bells", "Drums", "Rattles", "Horns", "They run from house to house and jump in a circle around the hosts."],
    ["At Japan’s Setsubun festival, what do people toss to chase away bad spirits?", "Roasted beans", "Puffed rice", "Dried seaweed", "Orange peels", "One custom is to eat as many of these as your age in years."],
    ["At Turkey’s Kırkpınar oil wrestling festival, what are the wrestlers’ trousers made of?", "Leather", "Silk", "Wool", "Canvas", "Their thick trousers can be made from buffalo hide. The winner earns a golden belt."],
    ["In a Mongolian herding ritual, what might persuade a camel to adopt an orphaned calf?", "A special song", "A flower garland", "A salt bath", "A painted saddle", "The singer adjusts the melody to the mother’s reactions. A flute can accompany the song."],
  ]),
  ...set('hard', [
    ["Japan’s koinobori are colorful windsocks flown for Children’s Day. Which fish do they copy?", "Carp", "Tuna", "Flying fish", "Sea bass", "The fabric fish look as if they’re swimming when the wind fills them."],
    ["In Vanuatu’s sand drawing tradition, what tool traces a continuous line across the ground?", "One finger", "A split reed", "A shell edge", "A bird quill", "The designs can record songs, local histories and even instructions for dances."],
    ["Atop the pole in Mexico’s Voladores ceremony, what does the musician play with a small drum?", "A flute", "A brass bell", "A trumpet", "A string of shells", "Four other performers circle the pole on long ropes as they descend."],
    ["Across parts of East and Southeast Asia, what do traditional tugging rituals hope to bring?", "A good rice harvest", "A healthy new herd", "Calmer seas", "Luck on a hunt", "Two teams often pull opposite ends, but the hoped-for prosperity is shared by the community."],
  ]),
  // Art and sound
  ...set('easy', [
    ["Vienna’s Vegetable Orchestra makes carrot flutes and leek violins. What becomes of the offcuts?", "Soup for the audience", "Paint for posters", "Stage confetti", "Seeds for a garden", "The musicians make fresh instruments for each show. Some last only about six hours."],
    ["How can a stretch of road play a tune through your car tires?", "Spaced grooves", "Magnetic paint", "Colored lights", "Soft rubber paving", "The spacing sets the notes. Drivers hear the intended tune at just the right speed."],
    ["What can musicians in Norway carve into instruments for a concert on a frozen fjord?", "Ice", "Driftwood", "Granite", "Antlers", "At one festival even the arena was carved from the same material."],
    ["How many piano notes did David Tudor play at the premiere of John Cage’s 4′33″?", "None", "One", "Four", "Thirty-three", "He opened and closed the keyboard lid to mark the work’s three movements."],
  ]),
  ...set('medium', [
    ["Look at Holbein’s “The Ambassadors” from a sharp angle. What does the long smudge turn into?", "A skull", "A globe", "A violin", "A crown", "The stretched image lies between the two men’s feet. From straight ahead it barely makes sense."],
    ["In Vietnam’s central highlands, village musicians can play up to 12 of what in one group?", "Gongs", "Trumpets", "Music boxes", "Tubas", "Each musician carries one. The biggest can be 80 centimeters across."],
    ["At Virginia’s Luray Caverns, what do the keys of an unusual organ make little mallets tap?", "Stalactites", "Glass bottles", "Copper bells", "Animal bones", "The notes come from natural stone formations spread across roughly three acres."],
    ["Where is the tiny royal library that Arthur Conan Doyle wrote a miniature story for?", "In a dolls’ house", "Inside a locket", "In a toy train", "Inside a watch", "Queen Mary’s miniature home even had working plumbing and tiny toilet paper."],
  ]),
  ...set('hard', [
    ["Who posed as the pitchfork holder in Grant Wood’s “American Gothic”?", "His dentist", "His father", "His schoolteacher", "His gardener", "Wood’s sister Nan posed for the woman standing beside him."],
    ["What happened to Rembrandt’s “The Night Watch” when it moved to Amsterdam’s town hall in 1715?", "Every edge was cut", "It was gilded", "It was folded", "It was repainted", "To fit the canvas between doors, about 60 centimeters came off the left side alone."],
    ["Painters once paid a fortune for blue ultramarine pigment. Which stone supplied it?", "Lapis lazuli", "Turquoise", "Sapphire", "Aquamarine", "The blue mineral was so hard to extract that the pigment could rival gold in value."],
    ["An organ concert began in Halberstadt, Germany, in 2001. When is it scheduled to end?", "2640", "2080", "2150", "2400", "John Cage called the piece “As Slow as Possible.” The performers planned for 639 years."],
  ]),
  // Kitchen surprises
  ...set('easy', [
    ["How do growers in Japan get some watermelons to come out cube-shaped?", "Grow them in boxes", "Cut off six sides", "Chill them overnight", "Stack them in piles", "Some growers used glass molds so the fruit changed shape as it grew."],
    ["Why does flooding a cranberry bed make it easier to gather the ripe berries once they’re loose?", "They float", "They turn bright red", "They double in size", "They form clusters", "Farmers can herd the berries into one corner of the flooded bed."],
    ["What gives the famous eggs sold in Japan’s Ōwakudani valley their black shells?", "A volcanic hot spring", "A bath of soy sauce", "Squid ink", "A coating of charcoal", "Sulfur darkens the shells as the eggs cook in the bubbling pools."],
    ["What makes up most of a Japanese raindrop cake, a clear dome that wobbles on the plate?", "Water", "Coconut oil", "Egg white", "Rice syrup", "A little agar helps the liquid keep its shape. The dessert looks like one enormous drop."],
  ]),
  ...set('medium', [
    ["Which fruit can replace tomatoes in a popular Filipino ketchup?", "Banana", "Mango", "Pineapple", "Papaya", "The sauce starts out brownish yellow. A little coloring can give it that familiar red look."],
    ["Squeeze a little lemon into blue butterfly pea tea. Which color can it turn?", "Purple", "Orange", "Green", "Brown", "Its pigments respond to acidity, so a squeeze of citrus can put on quite a show."],
    ["To make traditional ice wine, what must happen to the grapes before they’re picked?", "Freeze on the vine", "Dry into raisins", "Split in the sun", "Turn completely white", "Pressing frozen grapes leaves much of the water behind as ice, concentrating the sweet juice."],
    ["What can happen to a slice of sour lemon after you eat a miracle berry?", "It tastes sweet", "It tastes salty", "It tastes smoky", "It tastes spicy", "A protein called miraculin changes how your sweet receptors respond to acid."],
  ]),
  ...set('hard', [
    ["When neighbors in South Korea gather for kimjang, what are they making together?", "Kimchi", "Rice cakes", "Soy sauce", "Buckwheat noodles", "The big gathering happens in late autumn. Preparations can start as early as spring."],
    ["Indonesia’s Ayam Cemani chickens have black feathers and bones. What color eggs do they lay?", "Cream", "Black", "Turquoise", "Olive green", "Even the beak and heart are dark, yet the blood is still red."],
    ["Which part of the marsh mallow plant supplied an ingredient for early marshmallow sweets?", "The root", "The petals", "The seeds", "The pollen", "An early recipe combined the plant’s sap with sugar and egg white."],
    ["A truckload of which food kept a fire burning for days in a Norwegian road tunnel in 2013?", "Brown cheese", "Smoked salmon", "Crispbread", "Dried cod", "The truck carried about 27 tonnes of brunost. The fire burned for five days."],
  ]),
  // Out and about
  ...set('easy', [
    ["At Fire Station 6 in Livermore, California, what’s so old it got a 125th birthday party in 2026?", "A light bulb", "A fire engine", "An alarm bell", "A fire helmet", "First lit in 1901, it even has a dedicated webcam so you can watch it glow."],
    ["At Thailand’s Maeklong market, sellers pull back their awnings to let what through?", "A train", "A ferry", "A parade float", "A herd of cattle", "A whistle warns vendors to move produce off the tracks and fold away umbrellas."],
    ["Guests at a hotel near Uyuni, Bolivia, are asked not to lick walls built from what?", "Salt blocks", "Ice blocks", "Sugar bricks", "Clay bricks", "Blocks of the same material also form tables, chairs and beds."],
    ["Where do bakers at Iceland’s Laugarvatn Fontana put rye dough to bake it with geothermal heat?", "Under the ground", "On a sunny rooftop", "In a waterfall", "On a sheet of ice", "They dig up the warm loaf after 24 hours surrounded by steam and black sand."],
  ]),
  ...set('medium', [
    ["What passes right through the middle floors of Osaka’s Gate Tower office building?", "A highway", "A ski lift", "A canal", "A roller coaster", "Traffic runs through space on the fifth, sixth and seventh floors."],
    ["How does the Rolling Bridge at London’s Paddington Basin open?", "Curls into a loop", "Sinks into the water", "Splits lengthwise", "Folds like a fan", "The hydraulic parts that do the work look like ordinary handrail supports."],
    ["What can you ride up the outside of a cliff at China’s Bailong attraction?", "A glass elevator", "A spiral escalator", "A giant swing", "A rack railway", "It has two decks and climbs more than 300 meters in under two minutes."],
    ["Bruges has an underground pipeline that saves trucks a trip through the city. What flows in it?", "Beer", "Olive oil", "Fresh milk", "Apple juice", "It runs for over three kilometers from a brewery to its bottling plant."],
  ]),
  ...set('hard', [
    ["On Floreana in the Galápagos, what serves as a postbox in a tradition started by whalers?", "A wooden barrel", "An old lifeboat", "A stone oven", "A hollow tree", "Visitors can pick out a postcard addressed near their home and deliver it themselves."],
    ["Roughly how long is a typical flight in the air from Westray to Papa Westray in Scotland?", "One minute", "Eight minutes", "Twenty minutes", "Half an hour", "The two island airports are only about 2.7 kilometers apart."],
    ["What are the blue and yellow lights in Norway’s Lærdal road tunnel meant to suggest?", "A sunrise", "The northern lights", "A starry sky", "A forest canopy", "Three huge caverns break the drive into four sections. Each has its own artificial dawn."],
    ["A summerhouse in Dunmore, Scotland, is topped with a giant stone version of what fruit?", "A pineapple", "An apple", "A pear", "A pomegranate", "The estate’s gardeners once grew the real tropical fruit in special pits."],
  ]),
  // Odd archives
  ...set('easy', [
    ["In a 1957 April Fools’ hoax, what did the BBC show a Swiss family picking off trees?", "Spaghetti", "Pretzels", "Cheese cubes", "Popcorn", "Some viewers contacted the BBC to ask how to grow their own trees."],
    ["A heist uncovered in 2012 took thousands of tons of what from a reserve in Quebec?", "Maple syrup", "Chocolate sauce", "Honey", "Apple juice", "The thieves filled some of the empty barrels with water and put them back."],
    ["What does a vault in Norway’s Arctic Svalbard islands store to protect the world’s food supply?", "Crop seeds", "Sacks of flour", "Freeze-dried meals", "Blocks of butter", "Svalbard’s vault safeguards samples from almost every country in the world."],
    ["A 1902 cartoon of which US president inspired a famous stuffed toy bear?", "Theodore Roosevelt", "Abraham Lincoln", "Harry Truman", "George Washington", "Brooklyn candy shop owner Morris Michtom called his creation Teddy’s Bear."],
  ]),
  ...set('medium', [
    ["Which British landmark was rebuilt in Arizona’s Lake Havasu City with its old outer stones?", "London Bridge", "Tower Bridge", "Marble Arch", "Nelson’s Column", "Crews numbered the facing stones so each one could go back in the right place."],
    ["What date came right after September 2, 1752, in Britain?", "September 14", "September 3", "September 8", "September 20", "Switching to the Gregorian calendar gave Britain a September with just 19 days."],
    ["What was printed upside down on the rare 1918 US postage stamp called the Inverted Jenny?", "An airplane", "A steam train", "A sailing ship", "A stagecoach", "Only one sheet of 100 of these misprinted 24-cent stamps was discovered."],
    ["In the Turkish art of ebru, where do artists float colors before transferring them to paper?", "A pan of water", "A pool of honey", "A bath of milk", "A tub of wax", "Artists can coax the colors into flowers, leaves and even mosques."],
  ]),
  ...set('hard', [
    ["In an ancient clay tablet complaint to Ea-nasir, what did Nanni say was poor quality?", "Copper", "Silk", "Wine", "Olive oil", "Nanni was also angry about the way the merchant treated his messengers."],
    ["What did navigators from the Marshall Islands map on stick charts to help steer their canoes?", "Ocean swells", "Wind speeds", "Water depths", "Star positions", "A shell tied to the chart could stand for an island."],
    ["In a traditional chained library, what usually faces out when a book is on its shelf?", "The page edges", "The spine", "The front cover", "The back cover", "Readers could open a book without turning it around and tangling the chain."],
    ["What crushed the hard drive holding Terry Pratchett’s unfinished work, at his request?", "A steamroller", "A wrecking ball", "A car crusher", "A hydraulic press", "His assistant arranged for it to happen at the Great Dorset Steam Fair in 2017."],
  ]),
  // Unlikely helpers
  ...set('easy', [
    ["What official title did Larry the cat earn at 10 Downing Street in London?", "Chief Mouser", "Garden Inspector", "Keeper of the Door", "Chief Food Taster", "Larry moved in from Battersea Dogs & Cats Home in 2011."],
    ["What breed of dog is Mayor Max III, the unofficial mayor of Idyllwild, California?", "Golden retriever", "Border collie", "Dalmatian", "German shepherd", "All three mayors named Max have shared the middle name Mighty-Dog."],
    ["Pelorus Jack spent over 20 years escorting ships in New Zealand waters. What was he?", "A dolphin", "A sea lion", "A sea turtle", "A manta ray", "Jack would meet boats near the entrance to Pelorus Sound and travel with them to French Pass."],
    ["In a 2009 South African race against broadband, what did Winston the pigeon carry?", "A memory stick", "A paper map", "A tiny camera", "A music cassette", "By the time Winston delivered the data, the internet connection had sent just 4% of it."],
  ]),
  ...set('medium', [
    ["Alfa and Beto helped run a traveling library in Colombia by carrying books. What were they?", "Donkeys", "Llamas", "Horses", "Camels", "Teacher Luis Soriano called his library the Biblioburro."],
    ["Tama wore a custom hat and served as stationmaster at Kishi Station in Japan. What was Tama?", "A cat", "A dog", "A rabbit", "A monkey", "The railway paid Tama in cat food and gave her a gold name tag."],
    ["Which animals do rowers in scarlet shirts count and check on England’s River Thames each year?", "Swans", "Otters", "Seals", "Ducks", "The five-day tradition is called Swan Upping. The team weighs and measures the young birds."],
    ["A golden cape at London’s V&A museum was woven from the silk of which animals in Madagascar?", "Spiders", "Moth caterpillars", "Mussels", "Ants", "It took over a million golden orb-weavers to supply silk for the cape and its matching shawl."],
  ]),
  ...set('hard', [
    ["What is the traditional horn of the whale crier in Hermanus, South Africa, made from?", "Kelp", "Bamboo", "Copper", "A conch shell", "The crier sounds the horn to tell people where whales have been spotted."],
    ["What kind of bird at Edinburgh Zoo received the rank of brigadier from Norway’s King’s Guard?", "A king penguin", "A golden eagle", "A snowy owl", "A puffin", "The zoo’s second penguin named Nils Olav had already received a knighthood in 2008."],
    ["Alex learned over 100 vocal labels in a famous animal intelligence study. What bird was he?", "An African grey", "A scarlet macaw", "A budgie", "A cockatoo", "He could also count groups of up to six objects."],
    ["In an old English custom, which creatures were formally told about a family wedding?", "Bees", "Hens", "Pigeons", "Horses", "A 19th-century account from Lincolnshire says the bees even got a piece of wedding cake."],
  ]),
]
