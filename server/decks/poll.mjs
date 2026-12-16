// Fixed snapshots. Keep the question, sample and metric together, so a moving
// chart or a round of simultaneous players never changes the answer mid-game.
// For microdata we use unweighted shares of respondents to that question,
// rounded to one decimal place. Each card has four distinct displayed values.
const share = (n, denominator) => Math.round(n * 1000 / denominator) / 10

function survey(folder, period, category, note) {
  return (prompt, choices) => ({
    prompt, period, category, rows: Object.entries(choices), note,
    source: 'FiveThirtyEight',
    url: 'https://github.com/fivethirtyeight/data/tree/master/' + folder,
    license: 'https://creativecommons.org/licenses/by/4.0/',
  })
}

const flights = survey('flying-etiquette-survey', '2014', 'Air travel',
  'Share who said “somewhat rude” or “very rude” among those who answered each question.')
const armrests = survey('flying-etiquette-survey', '2014', 'Air travel',
  'Share of 856 responses about a row of three airplane seats.')
const stretch = survey('flying-etiquette-survey', '2014', 'Air travel',
  'Share of 855 people giving an acceptable number of trips out of a non-aisle seat.')
const forecast = survey('weather-check', '2015', 'Everyday habits',
  'Share of 917 people who named a go-to source for the weather forecast.')
const steak = survey('steak-survey', '2014', 'Steak night',
  'Share of the 432 people who gave a steak preference.')
const risk = survey('steak-survey', '2014', 'Risk taking',
  'Share answering yes to each question. Between 537 and 539 people answered each one.')
const sleep = survey('sleeping-alone-data', '2014', 'Couples',
  'Share of 482 people who gave a reason for sleeping apart. They could pick several.')
const menu = survey('thanksgiving-2015', '2015', 'Thanksgiving',
  'Share of 980 Thanksgiving celebrants who typically have each dish. Multiple picks allowed.')
const travel = survey('thanksgiving-2015', '2015', 'Thanksgiving',
  'Share of 951 people who answered the travel question.')
const candy = survey('candy-power-ranking', '2017', 'Trick or treat',
  'Win rate in head-to-head online votes against other Halloween treats.')
const food = survey('food-world-cup', '2014', 'World food',
  'Share giving the top rating of 5 among those familiar with each cuisine.')
const men = survey('masculinity-survey', '2018', 'Life & dating',
  'Weighted responses from men in the FiveThirtyEight, WNYC and SurveyMonkey poll.')

// YouGov US Ratings, all adults. The live pages roll forward each quarter.
// Popularity is the positive opinion figure, not familiarity or vote share.
function ratings(page, category, prompt, choices) {
  return {
    category, prompt, period: 'US · Q3 2026', rows: Object.entries(choices),
    source: 'YouGov Ratings', url: 'https://yougov.com/en-us/ratings/' + page,
    note: 'US adults with a positive opinion in July–September 2026. Live ratings change.',
  }
}

export const polls = [
  flights('Which airplane move did the most people call rude?', {
    'Reclining your seat': share(352,854), 'Waking someone to use the bathroom': share(315,850),
    'Asking to swap seats for friends': share(219,850), 'Moving to an unsold seat': share(165,855),
  }),
  flights('Which of these got the most disapproval on a plane?', {
    'Waking someone to walk around': share(624,850), 'Bringing a baby': share(257,849),
    'Chatting to a stranger': share(180,855), 'Asking to swap seats for family': share(145,850),
  }),
  armrests('Three seats, two armrests. Which rule got the most votes?', {
    'Share them': share(587,856), 'Middle seat gets both': share(119,856),
    'First come, first served': share(87,856), 'Window and aisle get one each': share(18,856),
  }),
  stretch('On a six-hour flight, how many times is it OK to squeeze past the aisle seat?', {
    'Three times': share(296,855), Twice: share(277,855), 'Four times': share(111,855), Once: share(67,855),
  }),
  forecast('How did the most people check the weather back in 2015?', {
    'Built-in phone app': share(213,917), 'Local TV news': share(189,917),
    'Internet search': share(130,917), Radio: share(31,917),
  }),
  steak('How did the most steak eaters want theirs cooked?', {
    'Medium rare': share(166,432), Medium: share(132,432), 'Medium well': share(75,432), 'Well done': share(36,432),
  }),
  risk('Which risk did the most people admit to taking?', {
    'Speeding': share(480,539), 'Gambling': share(257,537), 'Cheating on a partner': share(92,539), 'Skydiving': share(36,538),
  }),
  sleep('What made the most couples sleep in separate beds?', {
    'Snoring': share(220,482), 'Different sleep schedules': share(78,482),
    'Different room temperatures': share(50,482), 'Not sharing the covers': share(14,482),
  }),
  sleep('Which reason for sleeping apart came up most often?', {
    'Someone was sick': share(126,482), 'An argument': share(74,482),
    'Sleeping next to a child': share(55,482), 'Not enough space': share(25,482),
  }),
  men('Why did men try to pick up the check on a first date?', {
    'It feels right': 66, 'I did the asking': 49, 'People expect it': 27, 'I earn more': 11,
  }),
  men('Which activity did the most men say they did often?', {
    'Watch sports': 38, 'Work out': 21, 'Ask friends for personal advice': 14, 'Cry': 7,
  }),
  men('Where did men get ideas about being a good man?', {
    'Father figures': 64, 'Mother figures': 41, 'Friends': 35, 'Pop culture': 23,
  }),
  men('What did the most men worry about almost daily?', {
    'Money': 53, 'Mental health': 32, 'Hair or hairline': 19, 'Height': 6,
  }),
  menu('Which pie turned up at the most Thanksgiving dinners?', {
    Pumpkin: share(729,980), Apple: share(514,980), Pecan: share(342,980), Cherry: share(113,980),
  }),
  menu('Which Thanksgiving side was on the most tables?', {
    'Mashed potatoes': share(817,980), 'Green beans or green bean casserole': share(686,980),
    'Corn': share(464,980), 'Mac and cheese': share(206,980),
  }),
  menu('Beyond pie, what did the most people have for dessert?', {
    'Ice cream': share(266,980), Cookies: share(204,980), Brownies: share(128,980), 'Carrot cake': share(72,980),
  }),
  travel('Which Thanksgiving travel plan was the most common?', {
    'Staying home': share(396,951), 'Somewhere in town': share(276,951),
    'A short drive out of town': share(197,951), 'A long drive or flight': share(82,951),
  }),
  food('Which cuisine earned the highest share of perfect 5s?', {
    Italian: share(607,1197), Mexican: share(366,1222), French: share(265,1046), German: share(134,1034),
  }),
  food('Which Asian cuisine had the highest share of “love it” ratings?', {
    Thai: share(242,931), Japanese: share(236,1066), Chinese: share(226,1158), Vietnamese: share(109,718),
  }),
  food('Which European cuisine earned the biggest share of top marks?', {
    Greek: share(223,1017), Spanish: share(166,908), Irish: share(64,903), English: share(51,1054),
  }),
  food('Which cuisine had the highest share of 5-star ratings?', {
    American: share(404,1253), Indian: share(216,1028), Brazilian: share(69,547), Australian: share(36,483),
  }),
  candy('Which chocolate treat had the best win rate?', {
    'Reese’s Peanut Butter Cups': 84.2, 'Kit Kat': 76.8, 'M&M’s': 66.6, 'Hershey’s Kisses': 55.4,
  }),
  candy('Which fruity candy had the best win rate?', {
    Starburst: 67, Skittles: 63.1, 'Swedish Fish': 54.9, Twizzlers: 45.5,
  }),
  candy('Which candy bar was hardest to beat in a vote?', {
    Twix: 81.6, Snickers: 76.7, Butterfinger: 70.7, 'Almond Joy': 50.3,
  }),
  candy('Cash or candy? Which won the biggest share of matchups?', {
    'A quarter': 46.1, 'Pop Rocks': 41.3, 'Candy corn': 38, 'A dime': 32.3,
  }),
  candy('Which gummy treat was the toughest opponent?', {
    'Sour Patch Kids': 59.9, 'Haribo Gold Bears': 57.1, 'Haribo Twin Snakes': 42.2, 'Haribo Happy Cola': 34.2,
  }),
  ratings('cities', 'US cities', 'Which big city got the most love?', {
    'New York City': 65, 'Las Vegas': 62, Miami: 59, 'Los Angeles': 57,
  }),
  ratings('countries', 'Travel', 'Which country did Americans like most?', {
    Canada: 74, Japan: 72, Australia: 70, France: 62,
  }),
  ratings('countries', 'Europe', 'Which European country was most popular with Americans?', {
    Italy: 72, Ireland: 70, 'United Kingdom': 65, Spain: 60,
  }),
  ratings('dishes', 'Party food', 'Which party food was the biggest crowd pleaser?', {
    Nachos: 82, Salsa: 80, Quesadilla: 77, Guacamole: 70,
  }),
  ratings('beverages', 'Soft drinks', 'Which soda brand had the most fans?', {
    'Coca-Cola': 73, 'Canada Dry': 71, 'Dr Pepper': 69, Pepsi: 68,
  }),
  ratings('sports-teams', 'Basketball', 'Which NBA team had the widest appeal?', {
    'Los Angeles Lakers': 51, 'Chicago Bulls': 49, 'New York Knicks': 46, 'Golden State Warriors': 45,
  }),
  ratings('video-games', 'Video games', 'Which video game had the highest approval rating?', {
    'Super Mario Bros.': 63, 'Mario Kart 8': 52, Minecraft: 49, 'Mortal Kombat': 46,
  }),
  ratings('all-time-movies', 'Film classics', 'Which film classic had the most fans?', {
    'The Wizard of Oz': 80, Ghostbusters: 77, 'Jurassic Park': 74, Titanic: 72,
  }),
  ratings('all-time-tv-shows', 'Small screen', 'Which TV show did the most people like?', {
    'Sesame Street': 77, 'Jeopardy!': 72, 'The Simpsons': 68, 'Family Feud': 62,
  }),
  ratings('all-time-actors-actresses', 'Hollywood', 'Which screen legend was most popular?', {
    'Morgan Freeman': 83, 'Robin Williams': 80, 'Jackie Chan': 78, 'Tom Hanks': 74,
  }),
  ratings('contemporary-actresses', 'Movie stars', 'Which leading lady was most popular?', {
    'Sandra Bullock': 79, 'Cameron Diaz': 69, 'Julia Roberts': 67, 'Emma Stone': 66,
  }),
  ratings('classic-rock-music-artists', 'Classic rock', 'Which classic rock band got the highest rating?', {
    Queen: 73, 'The Rolling Stones': 69, Aerosmith: 66, 'Pink Floyd': 62,
  }),
  ratings('pop-artists', 'Pop stars', 'Which pop powerhouse had the biggest fan base?', {
    Adele: 72, 'Lady Gaga': 64, Shakira: 62, Beyoncé: 58,
  }),
  ratings('alternative-indie-music-artists', 'Guitar bands', 'Which band won the popularity contest?', {
    Nirvana: 62, 'Pearl Jam': 55, U2: 51, Oasis: 44,
  }),
  ratings('rap-hiphop-artists', 'Hip-hop', 'Which rapper got the most thumbs up?', {
    Eminem: 59, 'Tupac Shakur': 56, '50 Cent': 50, Pitbull: 46,
  }),
  ratings('country-music-artists', 'Country music', 'Which country star was the most popular?', {
    'Dolly Parton': 80, 'Johnny Cash': 73, 'Willie Nelson': 63, 'Shania Twain': 57,
  }),
  ratings('christmas-movies', 'Holiday movies', 'Which holiday movie had the most fans?', {
    'Home Alone': 79, 'The Polar Express': 66, Elf: 64, 'The Muppet Christmas Carol': 57,
  }),
  ratings('2023-movies', 'Cinema · 2023', 'Which 2023 movie was the most popular?', {
    Oppenheimer: 58, Barbie: 53, 'The Super Mario Bros. Movie': 48, Wonka: 44,
  }),
  ratings('2024-movies', 'Cinema · 2024', 'Which of these 2024 movies did the most people like?', {
    'Deadpool & Wolverine': 54, 'Despicable Me 4': 51, Wicked: 48, 'Sonic the Hedgehog 3': 44,
  }),
  ratings('2025-movies', 'Cinema · 2025', 'Which 2025 movie got the most love?', {
    Superman: 56, 'Lilo & Stitch': 49, 'Jurassic World Rebirth': 43, 'Snow White': 38,
  }),
  ratings('star-wars-movies', 'Space movies', 'Which Star Wars movie got the highest rating?', {
    'The Empire Strikes Back': 62, 'A New Hope': 58, 'The Force Awakens': 53, 'Rogue One': 50,
  }),
  ratings('pixar-movies', 'Animation', 'Which Pixar film had the most fans?', {
    'Toy Story': 77, 'Monsters, Inc.': 70, 'WALL-E': 60, Coco: 53,
  }),
  ratings('marvel-movies', 'Superhero films', 'Which Marvel movie was the most popular?', {
    'Iron Man': 66, 'Black Panther': 64, 'Doctor Strange': 57, 'Ant-Man': 52,
  }),
  ratings('dc-movies', 'Movie night', 'Which DC movie did the most people like?', {
    'Wonder Woman': 56, Aquaman: 49, 'Suicide Squad': 43, 'Shazam!': 37,
  }),
]
