// More characters for Who Am I?, so a full room can pick Myths or Literature.
// Append new ones at the end, because saved histories store positions.
export const legendIdentities = [
  {
    name: 'Hera', aliases: ['Juno', 'Queen Hera'], category: 'Myths',
    clues: [
      'I’m a queen with a famously bad temper.',
      'The peacock is my bird, and marriage is my business.',
      'I made life very hard for Hercules, my husband’s son.',
      'I’m the wife of Zeus and queen of Mount Olympus.',
    ],
  },
  {
    name: 'Ares', aliases: ['Mars', 'God Ares'], category: 'Myths',
    clues: [
      'My own father said he disliked me more than any other god.',
      'I had a love affair with Aphrodite, and it ended in a net.',
      'I ride into battle with Fear and Terror, my two sons.',
      'I’m the Greek god of war, called Mars by the Romans.',
    ],
  },
  {
    name: 'Dionysus', aliases: ['Bacchus', 'Dionysos', 'Dionysius'], category: 'Myths',
    clues: [
      'I was stitched into my father’s thigh until I was ready to be born.',
      'I travel with leopards, dancers and a very loud band.',
      'Greek theater began at festivals held for me.',
      'I’m the Greek god of wine and parties.',
    ],
  },
  {
    name: 'Cupid', aliases: ['Eros', 'Amor'], category: 'Myths',
    clues: [
      'I’m small, but I can make the mighty do silly things.',
      'I fell for Psyche, a mortal, after visiting her in the dark.',
      'I turn up on a lot of cards in the middle of February.',
      'I’m the winged Roman god who shoots arrows of love.',
    ],
  },
  {
    name: 'Persephone', aliases: ['Proserpina', 'Kore'], category: 'Myths',
    clues: [
      'I was picking flowers when my life changed.',
      'I ate a few pomegranate seeds and had to pay for it.',
      'When I go home to my mother Demeter, spring begins.',
      'I’m the queen of the underworld and the wife of Hades.',
    ],
  },
  {
    name: 'Cerberus', aliases: ['Kerberos', 'Three headed dog', 'Cerberos'], category: 'Myths',
    clues: [
      'I take my job at the gate very seriously.',
      'A lyre can put me to sleep, and so can a honey cake.',
      'Fetching me was the last labor of Hercules.',
      'I’m the three-headed dog that guards the underworld.',
    ],
  },
  {
    name: 'The Cyclops', aliases: ['Cyclops', 'Polyphemus', 'Cyclop'], category: 'Myths',
    clues: [
      'I keep sheep and live in a cave.',
      'A visitor told me that his name was Nobody.',
      'Odysseus escaped from me by hiding under a ram.',
      'I’m the giant with a single eye.',
    ],
  },
  {
    name: 'Pandora', aliases: ['Pandora’s Box'], category: 'Myths',
    clues: [
      'I was made from clay, and every god gave me a gift.',
      'I was told not to look, and I looked.',
      'When I closed the lid, only hope was left inside.',
      'I’m the woman who opened a jar, now called a box, full of troubles.',
    ],
  },
  {
    name: 'Prometheus', aliases: ['Promethius'], category: 'Myths',
    clues: [
      'I’m a Titan with a soft spot for humans.',
      'My name is said to mean “forethought”.',
      'An eagle came to eat my liver every day.',
      'I stole fire from the gods and gave it to people.',
    ],
  },
  {
    name: 'Perseus', aliases: ['Persius'], category: 'Myths',
    clues: [
      'My mother and I were put to sea in a wooden chest.',
      'I borrowed winged sandals and a very shiny shield.',
      'I saved Andromeda from a sea monster.',
      'I’m the hero who cut off Medusa’s head.',
    ],
  },
  {
    name: 'Theseus', aliases: ['Thesius'], category: 'Myths',
    clues: [
      'I found my father’s sword under a heavy rock.',
      'I forgot to change my ship’s sails, and it ended badly.',
      'Ariadne gave me a ball of thread to find my way out.',
      'I’m the hero who killed the Minotaur in the labyrinth.',
    ],
  },
  {
    name: 'Orpheus', aliases: ['Orfeo', 'Orfeus'], category: 'Myths',
    clues: [
      'My music could make trees and rocks move closer.',
      'I once sailed with the Argonauts and sang louder than the Sirens.',
      'I went to the underworld to bring back my wife, Eurydice.',
      'I’m the musician who looked back too soon.',
    ],
  },
  {
    name: 'Narcissus', aliases: ['Narkissos', 'Narciss'], category: 'Myths',
    clues: [
      'A nymph called Echo fell in love with me.',
      'I turned down everybody who liked me.',
      'A spring flower and a personality type are named after me.',
      'I fell in love with my own reflection in a pool.',
    ],
  },
  {
    name: 'Helen of Troy', aliases: ['Helen', 'Helen of Sparta', 'Fair Helen'], category: 'Myths',
    clues: [
      'Some say I hatched from an egg.',
      'I was married to Menelaus, the king of Sparta.',
      'Paris took me away, and a ten-year war followed.',
      'My face is said to have launched a thousand ships.',
    ],
  },
  {
    name: 'Sisyphus', aliases: ['Sisyphos', 'Sisiphus'], category: 'Myths',
    clues: [
      'I was a clever king who cheated death twice.',
      'My punishment is long, heavy and pointless.',
      'The philosopher Albert Camus said that you must imagine me happy.',
      'I push a boulder up a hill forever, and it always rolls back.',
    ],
  },
  {
    name: 'Hephaestus', aliases: ['Vulcan', 'Hephaistos', 'Hephestus'], category: 'Myths',
    clues: [
      'I was thrown off Mount Olympus and landed on an island.',
      'I walk with a limp and am married to Aphrodite.',
      'I made armor for Achilles.',
      'I’m the Greek god of fire and the blacksmith of the gods.',
    ],
  },
  {
    name: 'The Trojan Horse', aliases: ['Trojan Horse', 'Wooden Horse', 'Wooden Horse of Troy', 'Horse of Troy'], category: 'Myths',
    clues: [
      'I’m a gift that nobody should have accepted.',
      'I’m mostly made of planks, and I’m not empty.',
      'A kind of computer malware is named after me.',
      'I was rolled into a city with Greek soldiers hiding inside me.',
    ],
  },
  {
    name: 'The Hydra', aliases: ['Hydra', 'Lernaean Hydra', 'Lernean Hydra'], category: 'Myths',
    clues: [
      'I live in a swamp at Lerna.',
      'Fire is the only thing that really stops me.',
      'Beating me was the second labor of Hercules.',
      'Cut off one of my heads and two more grow back.',
    ],
  },
  {
    name: 'Osiris', aliases: ['Usir', 'Ausar'], category: 'Myths',
    clues: [
      'My skin is often painted green.',
      'My brother Set tricked me into climbing into a box.',
      'My wife Isis put me back together, piece by piece.',
      'I’m the Egyptian god who judges the dead.',
    ],
  },
  {
    name: 'Isis', aliases: ['Aset', 'Goddess Isis'], category: 'Myths',
    clues: [
      'I’m often drawn with a throne on my head.',
      'I tricked the sun god into telling me his secret name.',
      'I’m the mother of Horus.',
      'I’m the Egyptian goddess who brought Osiris back.',
    ],
  },
  {
    name: 'Horus', aliases: ['Horus the falcon', 'Heru'], category: 'Myths',
    clues: [
      'I fought my uncle Set for a throne.',
      'My eye was painted on boats and jewelry for protection.',
      'Every pharaoh was said to be me on earth.',
      'I’m the Egyptian sky god with the head of a falcon.',
    ],
  },
  {
    name: 'Freya', aliases: ['Freyja', 'Freja'], category: 'Myths',
    clues: [
      'I cry tears of gold.',
      'I own a cloak of falcon feathers that other gods like to borrow.',
      'Two cats pull my chariot.',
      'I’m the Norse goddess of love and beauty.',
    ],
  },
  {
    name: 'Gilgamesh', aliases: ['King Gilgamesh', 'Gilgamish'], category: 'Myths',
    clues: [
      'My best friend was Enkidu, a wild man from the plains.',
      'I searched for a plant that keeps you young, and a snake ate it.',
      'I ruled the city of Uruk, in what is now Iraq.',
      'I’m the hero of one of the oldest stories ever written down, on clay tablets.',
    ],
  },
  {
    name: 'Quetzalcoatl', aliases: ['Kukulkan', 'Quetzalcoatl the Serpent'], category: 'Myths',
    clues: [
      'I’m linked with the wind and the morning star.',
      'Some say I sailed away on a raft of snakes.',
      'I had temples in Teotihuacan and Cholula, in Mexico.',
      'I’m the feathered serpent god of the Aztecs.',
    ],
  },
  {
    name: 'The Kraken', aliases: ['Kraken', 'Giant Octopus'], category: 'Myths',
    clues: [
      'I’m a sailor’s worst nightmare.',
      'My home is said to be off the coasts of Norway and Greenland.',
      'I may have been inspired by real giant squid.',
      'I’m the many-armed monster that drags whole ships under.',
    ],
  },
  {
    name: 'The Loch Ness Monster', aliases: ['Loch Ness Monster', 'Nessie'], category: 'Myths',
    clues: [
      'I’m very shy around cameras.',
      'My most famous photo turned out to be a toy submarine with a head.',
      'I’m good for tourism in the Scottish Highlands.',
      'I’m the long-necked creature said to live in a deep lake near Inverness.',
    ],
  },
  {
    name: 'Bigfoot', aliases: ['Sasquatch', 'Big Foot'], category: 'Myths',
    clues: [
      'I’m tall, hairy and hard to photograph.',
      'The best-known film of me is from California in 1967.',
      'People look for me in the forests of the Pacific Northwest.',
      'I’m named after the prints I leave behind.',
    ],
  },
  {
    name: 'The Yeti', aliases: ['Yeti', 'Abominable Snowman'], category: 'Myths',
    clues: [
      'I like it high and cold.',
      'Climbers have come home with photos of my tracks.',
      'Sherpa stories warn about me, and Tintin went looking for me.',
      'I’m the giant, shaggy snow creature of the Himalayas.',
    ],
  },
  {
    name: 'The Unicorn', aliases: ['Unicorn'], category: 'Myths',
    clues: [
      'I’m on the royal coat of arms of the United Kingdom.',
      'I’m Scotland’s national animal.',
      'People once sold narwhal tusks and said they came from me.',
      'I look like a white horse with a single horn.',
    ],
  },
  {
    name: 'The Leprechaun', aliases: ['Leprechaun', 'Lepricon'], category: 'Myths',
    clues: [
      'I’m a shoemaker by trade.',
      'If you catch me, don’t look away, or I’ll be gone.',
      'I wear green, though older stories put me in red.',
      'I hide a pot of gold at the end of the rainbow.',
    ],
  },
  {
    name: 'The Tooth Fairy', aliases: ['Tooth Fairy', 'Toothfairy'], category: 'Myths',
    clues: [
      'I work nights, and I’m very quiet.',
      'In Spain and much of Latin America, a mouse does my job.',
      'I pay cash for something you no longer need.',
      'I look under children’s pillows for what fell out.',
    ],
  },
  {
    name: 'The Dragon', aliases: ['Dragon', 'Fire breathing dragon'], category: 'Myths',
    clues: [
      'In China I’m lucky, and in Europe I’m usually trouble.',
      'I’m on the flag of Wales.',
      'I like to sleep on a pile of gold.',
      'I’m a huge winged reptile that breathes fire.',
    ],
  },
  {
    name: 'Peter Pan', aliases: ['Pan'], category: 'Literature',
    clues: [
      'I came in through a window in London, looking for my shadow.',
      'I lead a gang called the Lost Boys.',
      'I fight a pirate captain who’s scared of a crocodile.',
      'I’m the boy who wouldn’t grow up.',
    ],
  },
  {
    name: 'Tinker Bell', aliases: ['Tinkerbell', 'Tink'], category: 'Literature',
    clues: [
      'I’m tiny, and I can hold only one feeling at a time.',
      'My voice sounds like a little bell.',
      'A sprinkle of my dust helps children fly.',
      'I’m the fairy who flies with Peter Pan.',
    ],
  },
  {
    name: 'Captain Hook', aliases: ['Hook', 'James Hook', 'Capt Hook'], category: 'Literature',
    clues: [
      'I went to a very good school, and I care about manners.',
      'A ticking sound makes me run.',
      'My first mate is called Smee.',
      'I’m the pirate who lost a hand to a crocodile in Neverland.',
    ],
  },
  {
    name: 'Winnie-the-Pooh', aliases: ['Pooh', 'Winnie the Pooh', 'Pooh Bear', 'Winnie'], category: 'Literature',
    clues: [
      'I once got stuck in a friend’s front door after a snack.',
      'I make up little songs that I call hums.',
      'I live in the Hundred Acre Wood with my friend Piglet.',
      'I’m a bear of very little brain who loves honey.',
    ],
  },
  {
    name: 'Harry Potter', aliases: ['Harry', 'The Boy Who Lived', 'Potter'], category: 'Literature',
    clues: [
      'I slept in a cupboard under the stairs.',
      'I’m good at catching a tiny golden ball on a broom.',
      'My best friends are Ron and Hermione.',
      'I’m the young wizard with a scar shaped like lightning.',
    ],
  },
  {
    name: 'Hermione Granger', aliases: ['Hermione', 'Hermoine', 'Hermione Grainger'], category: 'Literature',
    clues: [
      'My parents are dentists.',
      'I once used a time-turner to take more classes.',
      'I founded a society for the rights of house-elves.',
      'I’m the cleverest of the three friends at Hogwarts.',
    ],
  },
  {
    name: 'Gandalf', aliases: ['Gandalf the Grey', 'Gandalf the White', 'Mithrandir'], category: 'Literature',
    clues: [
      'I arrive precisely when I mean to.',
      'My fireworks are the talk of the Shire.',
      'I told a fiery monster that it could not pass.',
      'I’m the grey wizard who sends hobbits on adventures.',
    ],
  },
  {
    name: 'Frodo Baggins', aliases: ['Frodo'], category: 'Literature',
    clues: [
      'I grew up in Bag End with an uncle who liked adventures.',
      'I wear a shirt of mithril under my clothes.',
      'My gardener Sam comes along on my long walk.',
      'I’m the hobbit who carried the One Ring to Mordor.',
    ],
  },
  {
    name: 'Bilbo Baggins', aliases: ['Bilbo'], category: 'Literature',
    clues: [
      'Thirteen dwarves turned up at my house for tea.',
      'I won a riddle contest in the dark.',
      'I stole a cup from a dragon called Smaug.',
      'I’m the hobbit who found the ring in the first place.',
    ],
  },
  {
    name: 'Hercule Poirot', aliases: ['Poirot', 'Hercules Poirot', 'Inspector Poirot'], category: 'Literature',
    clues: [
      'I was a policeman in Belgium before I moved to England.',
      'I like my eggs the same size and my mustache perfect.',
      'I solved a murder on the Orient Express.',
      'I’m Agatha Christie’s detective with the “little gray cells”.',
    ],
  },
  {
    name: 'Miss Marple', aliases: ['Marple', 'Jane Marple'], category: 'Literature',
    clues: [
      'People underestimate me because I knit.',
      'I live in a village called St. Mary Mead.',
      'I solve crimes by comparing suspects with my neighbors.',
      'I’m Agatha Christie’s elderly amateur detective.',
    ],
  },
  {
    name: 'Juliet', aliases: ['Juliet Capulet', 'Juliette', 'Juliet from Romeo and Juliet'], category: 'Literature',
    clues: [
      'I’m thirteen, and my parents have picked a husband for me.',
      'I drink something that makes me look dead for a day.',
      'You can visit “my” balcony in Verona.',
      'I’m the girl from the Capulet family who loved Romeo.',
    ],
  },
  {
    name: 'Lady Macbeth', aliases: ['Mrs Macbeth', 'Lady MacBeth'], category: 'Literature',
    clues: [
      'I think my husband is too kind for his own good.',
      'I walk and talk in my sleep.',
      'I can’t get a spot of blood off my hands.',
      'I’m the wife who talks a Scottish lord into killing his king.',
    ],
  },
  {
    name: 'Moby Dick', aliases: ['Moby-Dick'], category: 'Literature',
    clues: [
      'I have a crooked jaw and scars from many harpoons.',
      'I sank a ship called the Pequod.',
      'A captain blames me for his missing leg.',
      'I’m the white whale in Herman Melville’s novel.',
    ],
  },
  {
    name: 'Captain Ahab', aliases: ['Ahab'], category: 'Literature',
    clues: [
      'I nailed a gold coin to the mast as a prize.',
      'I walk on a leg made of whalebone.',
      'My ship sails from Nantucket, and my crew thinks I’ve lost my mind.',
      'I’m the captain who hunts Moby Dick.',
    ],
  },
  {
    name: 'Long John Silver', aliases: ['Silver', 'John Silver'], category: 'Literature',
    clues: [
      'I run an inn called the Spy-glass and cook on a ship.',
      'Sailors call me Barbecue.',
      'My parrot is named after a pirate, Captain Flint.',
      'I’m the one-legged pirate in Treasure Island.',
    ],
  },
  {
    name: 'Huckleberry Finn', aliases: ['Huck Finn', 'Huck', 'Huckleberry'], category: 'Literature',
    clues: [
      'I don’t like shoes, school or clean clothes.',
      'I faked my own death to get away from my father.',
      'I float down the Mississippi on a raft with Jim.',
      'I’m Tom Sawyer’s best friend with a berry in my name.',
    ],
  },
  {
    name: 'Anne of Green Gables', aliases: ['Anne Shirley', 'Anne', 'Anne with an E'], category: 'Literature',
    clues: [
      'I was sent to the wrong family, who wanted a boy.',
      'I once dyed my hair green by mistake.',
      'I broke a slate over Gilbert’s head for calling me “Carrots”.',
      'I’m the red-haired orphan who grows up on Prince Edward Island.',
    ],
  },
  {
    name: 'Pippi Longstocking', aliases: ['Pippi', 'Pippi Longstockings'], category: 'Literature',
    clues: [
      'I have a suitcase full of gold coins.',
      'I can lift my own horse.',
      'I live alone in Villa Villekulla with a monkey called Mr. Nilsson.',
      'I’m the strongest girl in the world, with red braids that stick out.',
    ],
  },
  {
    name: 'Matilda', aliases: ['Matilda Wormwood'], category: 'Literature',
    clues: [
      'I read every children’s book in the library before I started school.',
      'I put superglue in my father’s hat.',
      'I can move a piece of chalk with my mind.',
      'I’m the Roald Dahl girl who beats the headmistress, Miss Trunchbull.',
    ],
  },
  {
    name: 'Willy Wonka', aliases: ['Wonka', 'Mr Wonka'], category: 'Literature',
    clues: [
      'Nobody had seen me for years before I opened my gates.',
      'I invented a gum that tastes like a three-course meal.',
      'I hid five golden tickets.',
      'I own the chocolate factory that Charlie visits.',
    ],
  },
  {
    name: 'The Little Prince', aliases: ['Little Prince', 'Le Petit Prince', 'Petit Prince'], category: 'Literature',
    clues: [
      'I look after a single rose and three volcanoes.',
      'A fox taught me that the important things are invisible to the eye.',
      'I met a pilot in the desert and asked him to draw a sheep.',
      'I’m the small, golden-haired boy from asteroid B 612.',
    ],
  },
  {
    name: 'Jay Gatsby', aliases: ['Gatsby', 'The Great Gatsby'], category: 'Literature',
    clues: [
      'I was born James Gatz in North Dakota.',
      'I call people “old sport”.',
      'I watch a green light across the bay.',
      'I throw huge parties on Long Island to win back Daisy.',
    ],
  },
  {
    name: 'Quasimodo', aliases: ['The Hunchback of Notre Dame', 'Hunchback of Notre Dame', 'Hunchback'], category: 'Literature',
    clues: [
      'I was left on the steps as a baby.',
      'My job has made me deaf.',
      'I carried Esmeralda to safety inside a cathedral.',
      'I’m the bell ringer of Notre-Dame.',
    ],
  },
  {
    name: 'D’Artagnan', aliases: ['Dartagnan', 'D Artagnan', 'Dartanian'], category: 'Literature',
    clues: [
      'I rode to Paris on an ugly yellow horse.',
      'On my first day I agreed to three duels.',
      'I’m not one of the title characters, but I joined them.',
      'I’m the friend of Athos, Porthos and Aramis in The Three Musketeers.',
    ],
  },
  {
    name: 'Jean Valjean', aliases: ['Valjean', 'Prisoner 24601', '24601', 'Jean Val Jean'], category: 'Literature',
    clues: [
      'I went to prison for stealing a loaf of bread.',
      'A bishop gave me his silver candlesticks.',
      'An inspector called Javert has chased me for years.',
      'I’m the hero of Les Misérables who raises Cosette.',
    ],
  },
  {
    name: 'Dr. Jekyll', aliases: ['Jekyll', 'Mr Hyde', 'Jekyll and Hyde', 'Henry Jekyll', 'Dr Jekyll and Mr Hyde'], category: 'Literature',
    clues: [
      'I’m a respected man in Victorian London.',
      'I left everything in my will to someone my friends can’t stand.',
      'I mixed a potion in my laboratory and drank it.',
      'I’m the good doctor who turns into someone wicked.',
    ],
  },
  {
    name: 'Paddington Bear', aliases: ['Paddington'], category: 'Literature',
    clues: [
      'I came to England from Peru with a label around my neck.',
      'I keep a sandwich under my hat in case of emergencies.',
      'I give people hard stares when they forget their manners.',
      'I’m the bear named after a London train station.',
    ],
  },
  {
    name: 'Aslan', aliases: ['The Lion from Narnia'], category: 'Literature',
    clues: [
      'My name is the Turkish word for what I am.',
      'I sang a whole world into being.',
      'I came back to life on a broken stone table.',
      'I’m the great lion of Narnia.',
    ],
  },
  {
    name: 'Mary Poppins', aliases: ['Mary Popins', 'Poppins'], category: 'Literature',
    clues: [
      'I arrived on the east wind.',
      'My carpet bag holds far more than it should.',
      'I look after the Banks children on Cherry Tree Lane.',
      'I’m the nanny who flies with an umbrella.',
    ],
  },
  {
    name: 'Katniss Everdeen', aliases: ['Katniss'], category: 'Literature',
    clues: [
      'I’m named after a plant that you can eat.',
      'I took my little sister’s place.',
      'I come from District 12, and I’m good with a bow.',
      'I’m the girl on fire in The Hunger Games.',
    ],
  },
  {
    name: 'James Bond', aliases: ['Bond', '007', 'Agent 007'], category: 'Literature',
    clues: [
      'My creator took my name from a man who wrote about birds.',
      'I order my martini shaken.',
      'I work for M and annoy Q.',
      'I’m the British spy with the number 007.',
    ],
  },
  {
    name: 'The Grinch', aliases: ['Grinch', 'Mr Grinch'], category: 'Literature',
    clues: [
      'I live in a cave with my dog, Max.',
      'My heart was said to be two sizes too small.',
      'I dressed up as Santa and cleaned out a whole town.',
      'I’m Dr. Seuss’s green grump who stole Christmas.',
    ],
  },
  {
    name: 'The Very Hungry Caterpillar', aliases: ['Hungry Caterpillar', 'Very Hungry Caterpillar', 'Caterpillar'], category: 'Literature',
    clues: [
      'I popped out of an egg on a Sunday.',
      'I left little holes in the pages behind me.',
      'On Saturday I ate cake, salami, a pickle and more, and got a stomachache.',
      'By the end of the book, I’m a beautiful butterfly.',
    ],
  },
  {
    name: 'The Gruffalo', aliases: ['Gruffalo'], category: 'Literature',
    clues: [
      'A small mouse made me up before we met.',
      'I have purple prickles all over my back.',
      'My favorite food is said to be owl ice cream.',
      'I have terrible tusks, terrible claws and a wart on the end of my nose.',
    ],
  },
]
