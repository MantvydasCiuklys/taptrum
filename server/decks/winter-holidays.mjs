// Christmas, New Year and the rest of the season. Keep each list in order and
// append new cards at the end, because saved histories store positions.
export const holidayTopic = 'Winter holidays'

// The first option is correct here. gradedQuiz assigns its slot before the room shuffle.
const set = (difficulty, rows) => rows.map(row => [holidayTopic, difficulty, ...row])

export const holidayQuiz = [
  ...set('easy', [
    ['What do children traditionally hang by the fireplace for Santa to fill?', 'Stockings', 'Mittens', 'Scarves', 'Lanterns', 'In an old story, Saint Nicholas drops gold down a chimney and it lands in stockings hung up to dry.'],
    ['Which of Santa’s reindeer has a shiny red nose?', 'Rudolph', 'Dasher', 'Comet', 'Blitzen', 'Rudolph first appeared in 1939, in a booklet from an American department store.'],
    ['What do people traditionally do under the mistletoe?', 'Kiss', 'Make a wish', 'Sing a carol', 'Swap gifts', 'Mistletoe grows on tree branches and takes its water from them.'],
    ['What brings Frosty the Snowman to life?', 'A magic hat', 'A magic scarf', 'A magic broom', 'A magic carrot', 'In the song, the children find an old silk hat and put it on his head.'],
    ['How many days of Christmas are there in the famous song?', '12', '7', '10', '24', 'Count every gift in every verse and you get 364, one short of a full year.'],
    ['In Home Alone, where is Kevin’s family flying when they leave him behind?', 'Paris', 'London', 'Rome', 'Tokyo', 'The 1990 film made Macaulay Culkin one of the most famous children in the world.'],
    ['Which green character tries to steal Christmas from the Whos?', 'The Grinch', 'Shrek', 'Kermit the Frog', 'Oscar the Grouch', 'He wasn’t green in the 1957 book. The color came with the 1966 cartoon.'],
    ['What drops in New York’s Times Square to mark the New Year?', 'A glowing ball', 'A giant apple', 'A silver star', 'A huge clock hand', 'The first one came down in 1907 and was covered in light bulbs.'],
    ['Which vegetable is the classic nose for a snowman?', 'A carrot', 'A radish', 'A potato', 'A cucumber', 'Olaf from Frozen has one too, and a reindeer who’d like to eat it.'],
    ['Which hot drink often comes with marshmallows melting on top?', 'Hot chocolate', 'Mint tea', 'Mulled wine', 'Black coffee', 'People in Central America were drinking chocolate thousands of years ago, though not a sweet version.'],
    ['What’s behind the little doors of many Advent calendars?', 'Chocolate', 'Coins', 'Candles', 'Bells', 'Early printed calendars from Germany had small pictures behind the doors instead.'],
    ['Which animals pull Santa’s sleigh?', 'Reindeer', 'Polar bears', 'Huskies', 'Horses', 'Among reindeer, both males and females can grow antlers.'],
    ['What do British families pull at Christmas dinner to hear a bang and find a paper crown?', 'A cracker', 'A ribbon', 'A bell rope', 'A balloon', 'A London candy maker, Tom Smith, came up with crackers in the 1840s.'],
    ['What is the candleholder that families light during Hanukkah often called?', 'A menorah', 'A samovar', 'A chandelier', 'A lava lamp', 'It holds nine candles. One of them is there to light the others.'],
    ['Why do Christmas trees stay green all winter?', 'They’re evergreens', 'They’re painted', 'They grow indoors', 'They’re frozen', 'Narrow, waxy needles lose very little water, so the tree can keep them all year.'],
  ]),
  ...set('medium', [
    ['What do people in Spain eat with the twelve chimes at midnight on New Year’s Eve?', 'Grapes', 'Olives', 'Almonds', 'Cherries', 'One goes in with every chime, for luck in each month of the year.'],
    ['Which city has received a tall Christmas tree from Oslo every year since 1947?', 'London', 'Paris', 'Rome', 'Madrid', 'It stands in Trafalgar Square as a thank-you for Britain’s support in World War II.'],
    ['Who leads the enemy army in The Nutcracker?', 'The Mouse King', 'The Snow Queen', 'A dragon', 'A wicked elf', 'Clara helps win the battle by throwing her slipper at him.'],
    ['Who released “All I Want for Christmas Is You” in 1994?', 'Mariah Carey', 'Whitney Houston', 'Céline Dion', 'Madonna', 'It first reached number one on the main US chart 25 years later.'],
    ['Counting his old partner Marley, how many ghosts visit Scrooge in A Christmas Carol?', 'Four', 'Two', 'Three', 'Six', 'Marley comes first and warns him about the other three.'],
    ['What became a popular Christmas dinner in Japan after a 1970s ad campaign?', 'Fried chicken', 'Pizza', 'Cheese fondue', 'Roast turkey', 'Many people order their KFC weeks ahead.'],
    ['What is a parol, seen all over the Philippines at Christmas?', 'A star-shaped lantern', 'A sticky rice cake', 'A bamboo drum', 'A paper hat', 'Some have thousands of lights that blink in patterns.'],
    ['Which animal made of straw is a classic Swedish Christmas decoration?', 'A goat', 'A pig', 'A rooster', 'A bear', 'The city of Gävle builds a giant one each year, and vandals have often burned it down.'],
    ['What do Germans call their sweet Christmas bread filled with dried fruit?', 'Stollen', 'Strudel', 'Spätzle', 'Pumpernickel', 'Its thick coat of powdered sugar hides plenty of butter.'],
    ['Which tall, airy Christmas cake comes from Milan?', 'Panettone', 'Tiramisu', 'Focaccia', 'Cannoli', 'Bakers often hang it upside down to cool so that it doesn’t collapse.'],
    ['On December 13, processions in Sweden wear candles and white gowns for which saint?', 'Lucia', 'Nicholas', 'Bridget', 'Valentine', 'Her name comes from the Latin word for light.'],
    ['What do people in Scotland call New Year’s Eve?', 'Hogmanay', 'Burns Night', 'Samhain', 'Beltane', 'By tradition, the first visitor through the door after midnight brings luck for the year.'],
    ['Which song, with words by Robert Burns, do many people sing at midnight on New Year’s Eve?', 'Auld Lang Syne', 'Danny Boy', 'Loch Lomond', 'Greensleeves', 'The title is Scots for something like “times long past.”'],
    ['In Die Hard, which city hosts the Christmas party that goes badly wrong?', 'Los Angeles', 'New York', 'Chicago', 'Boston', 'The tower in the movie is a real office building, Fox Plaza.'],
    ['In Elf, which city does Buddy travel to from the North Pole?', 'New York', 'Chicago', 'Los Angeles', 'Toronto', 'He sets off to find his father, who works in the Empire State Building.'],
  ]),
  ...set('hard', [
    ['How many dishes does a traditional Lithuanian Christmas Eve table have?', 'Twelve', 'Seven', 'Nine', 'Twenty', 'The meal is called Kūčios. None of the dishes contain meat.'],
    ['What do Lithuanian families pull from under the tablecloth on Christmas Eve to see the future?', 'A straw', 'A coin', 'A ribbon', 'A feather', 'A long one promises a long life.'],
    ['Which capital says it put up a decorated Christmas tree back in 1510?', 'Riga', 'Vilnius', 'Warsaw', 'Copenhagen', 'Tallinn disagrees, with a claim to a tree from 1441.'],
    ['Who wrote the song “White Christmas”?', 'Irving Berlin', 'Cole Porter', 'George Gershwin', 'Bing Crosby', 'Bing Crosby sang the version that’s often listed as the best-selling single ever.'],
    ['In which country was “Silent Night” first performed, in 1818?', 'Austria', 'Switzerland', 'Norway', 'Belgium', 'It was sung in a village church near Salzburg, with a guitar.'],
    ['Who turns up on the tenth day in “The Twelve Days of Christmas”?', 'Lords a-leaping', 'Pipers piping', 'Drummers drumming', 'Ladies dancing', 'The ladies come the day before, and the pipers and drummers after.'],
    ['Which island nation is one of the first places on Earth to reach the New Year?', 'Kiribati', 'Jamaica', 'Malta', 'Barbados', 'In the 1990s it moved the International Date Line so that all its islands share the same day.'],
    ['In which country do people smash old plates on their friends’ doorsteps for New Year?', 'Denmark', 'Portugal', 'Ireland', 'Hungary', 'A big pile of broken china means you have plenty of friends.'],
    ['What do many Brazilians wear on New Year’s Eve to wish for peace?', 'White clothes', 'Red hats', 'Gold masks', 'Green scarves', 'Crowds in Rio also jump over seven waves for luck.'],
    ['In Catalonia, a smiling log gives out presents on Christmas Eve. What do children do to it first?', 'Hit it with sticks', 'Sing it to sleep', 'Bury it in snow', 'Give it a bath', 'It’s called the Tió de Nadal. They keep it warm under a blanket and feed it in the days before.'],
    ['How many Yule Lads visit children in Iceland before Christmas?', '13', '3', '7', '24', 'Each has his own bad habit, such as licking spoons or slamming doors.'],
    ['Who prowls Iceland at Christmas and eats people who got no new clothes, according to folklore?', 'A giant cat', 'A white wolf', 'A one-eyed raven', 'A sea serpent', 'The Yule Cat has its own huge light sculpture in Reykjavík each winter.'],
    ['Which decoration on a Ukrainian Christmas tree is said to bring luck?', 'A spider web', 'A horseshoe', 'A fish bone', 'A string of onions', 'In the folktale, webs on a poor family’s tree turn to silver and gold in the morning light.'],
    ['How do many people in Caracas, Venezuela, travel to early Mass before Christmas?', 'On roller skates', 'On stilts', 'By canoe', 'On horseback', 'Some streets close to cars so the skaters have room.'],
    ['Which Christmas plant is named after a US diplomat who sent it home from Mexico?', 'Poinsettia', 'Holly', 'Mistletoe', 'Amaryllis', 'The red “petals” are really leaves. The flowers are the tiny yellow parts in the middle.'],
  ]),
]

export const holidayWords = [
  'Christmas tree', 'Santa Claus', 'reindeer', 'snowman', 'stocking', 'mistletoe', 'wreath', 'tinsel',
  'jingle bells', 'chimney', 'sleigh', 'wrapping paper', 'gingerbread house', 'eggnog', 'Christmas carol',
  'ugly sweater', 'Advent calendar', 'snow globe', 'nutcracker', 'North Pole', 'letter to Santa',
  'Secret Santa', 'roast turkey', 'mulled wine', 'fireworks', 'countdown', 'New Year’s resolution',
  'midnight kiss', 'champagne toast', 'menorah', 'dreidel', 'candy cane', 'fairy lights', 'tree topper',
  'the naughty list', 'Christmas market', 'ice skating', 'office party', 'leftovers', 'Christmas movie',
  'gift card', 'New Year’s Eve',
].map(word => ({ category: holidayTopic, word }))

export const holidayPairs = [
  ['Santa Claus', 'the Grinch'], ['Christmas tree', 'Christmas wreath'], ['snowman', 'gingerbread man'],
  ['mulled wine', 'hot chocolate'], ['Christmas Eve', 'New Year’s Eve'], ['reindeer', 'husky'],
  ['tinsel', 'fairy lights'], ['stocking', 'gift bag'], ['mistletoe', 'holly'],
  ['Christmas carol', 'lullaby'], ['ugly sweater', 'matching pajamas'], ['Advent calendar', 'countdown clock'],
  ['snow globe', 'crystal ball'], ['letter to Santa', 'thank-you card'], ['roast turkey', 'baked ham'],
  ['fireworks', 'sparklers'], ['New Year’s resolution', 'birthday wish'], ['elf', 'garden gnome'],
  ['chimney', 'fireplace'], ['sleigh', 'toboggan'], ['Secret Santa', 'gift exchange'],
  ['midnight kiss', 'champagne toast'], ['menorah', 'candlestick'], ['Christmas market', 'flea market'],
].map(([word, other]) => ({ category: holidayTopic, word, other }))

export const holidayFlip = [
  'Rudolph', 'The Grinch', 'Mrs. Claus', 'Frosty the Snowman', 'Ebenezer Scrooge', 'Jack Frost',
  'The Nutcracker', 'Father Time', 'The Three Wise Men', 'The Little Drummer Boy', 'Santa’s elves',
  'Mall Santa', 'The Snow Queen', 'Bad Santa', 'Miracle on 34th Street', 'How the Grinch Stole Christmas',
  'The Nightmare Before Christmas', 'A Christmas Carol', 'Santa’s Little Helper', 'The Santa Clause', 'Gremlins',
  'Jingle Bells', 'Silent Night', 'Last Christmas', 'White Christmas', 'Auld Lang Syne', 'Let It Snow',
  'Deck the Halls', 'Feliz Navidad', 'Baby, It’s Cold Outside', 'All I Want for Christmas Is You',
  'Ripping open a present', 'Going down a chimney', 'Kissing under the mistletoe', 'Hanging up lights',
  'Untangling fairy lights', 'Decorating the tree', 'Ice skating badly', 'Peeking at a present',
  'Pretending to like a gift', 'Singing carols', 'Waiting up for Santa', 'Carving a turkey',
  'Popping champagne', 'Counting down to midnight', 'Making a resolution', 'Breaking a resolution',
  'Falling asleep after dinner', 'Losing a mitten', 'Riding in a sleigh', 'Feeding a reindeer',
  'Carrying a tree home', 'Baking cookies for Santa', 'Opening an Advent calendar', 'Lighting the candles',
  'Spinning a dreidel', 'Returning a gift', 'Last-minute shopping', 'Tree topper', 'Wrapping paper',
  'Jingle bell', 'Snow boots', 'Ugly Christmas sweater', 'Tinsel', 'Advent wreath', 'Menorah', 'Dreidel',
  'Nutcracker doll', 'Santa’s sleigh', 'Sack of presents', 'Lump of coal', 'Wish list', 'Noisemaker',
  'Confetti cannon', 'Paper crown', 'Nativity scene', 'Christmas market', 'Fruitcake', 'Mulled wine',
  'Eggnog', 'Hot chocolate with marshmallows', 'Roast turkey', 'Cranberry sauce', 'Mashed potatoes',
  'Yule log', 'Roasted chestnuts', 'Chocolate coins', 'Brussels sprouts', 'Secret Santa', 'The naughty list',
  'The North Pole', 'Santa’s workshop', 'New Year’s Eve', 'The kids’ table', 'Office Christmas party',
  'Christmas pajamas', 'Family photo', 'Traveling home', 'Dead batteries', 'Too many leftovers',
]
