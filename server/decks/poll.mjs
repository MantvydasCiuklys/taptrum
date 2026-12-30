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

// Each note below states its own sample, since most of these questions differ.
const flyers = survey('flying-etiquette-survey', '2014', 'Air travel',
  'Share of 1,040 people who said how often they travel by plane.')
const opinions = survey('flying-etiquette-survey', '2014', 'Air travel',
  'Share choosing each answer. Between 854 and 856 people answered each question.')
const veryRude = survey('flying-etiquette-survey', '2014', 'Air travel',
  'Share who said “very rude”. Between 849 and 854 people answered each question.')
const smartwatch = survey('weather-check', '2015', 'Everyday habits',
  'Share of 917 people asked how likely they would be to check the weather on a smartwatch.')
const over60 = survey('weather-check', '2015', 'Everyday habits',
  'Share of 258 people aged 60 and over who named a go-to source for the weather forecast.')
const separate = survey('sleeping-alone-data', '2014', 'Couples',
  'Share of 1,079 people who said how often they sleep in separate beds when both partners are home.')
const apart = survey('sleeping-alone-data', '2014', 'Couples',
  'Share of 482 people who sometimes or always sleep in a separate bed from their partner.')
const together = survey('sleeping-alone-data', '2014', 'Couples',
  'Share of 481 people who sometimes or always sleep in a separate bed from their partner.')
const dinner = survey('thanksgiving-2015', '2015', 'Thanksgiving',
  'Share of 974 Thanksgiving celebrants who described their typical dinner.')
const habits = survey('thanksgiving-2015', '2015', 'Thanksgiving',
  'Share answering yes to each question. 974 celebrants answered about gravy and 951 about the rest.')
const kidsTable = survey('thanksgiving-2015', '2015', 'Thanksgiving',
  'Share of 951 Thanksgiving celebrants who gave an age cutoff for the kids’ table.')
const foodies = survey('food-world-cup', '2014', 'World food',
  'Share of 1,373 people who took the world cuisine survey.')
const familiar = survey('food-world-cup', '2014', 'World food',
  'Share of 1,280 people who rated each cuisine rather than saying they were unfamiliar with it.')
const liked = survey('food-world-cup', '2014', 'World food',
  'Share giving a 4 or 5 out of 5, “like” or “love”, among the 383 or more people familiar with each cuisine.')
const heroes = survey('star-wars-survey', '2014', 'Star Wars',
  'Share with a “very” or “somewhat” favorable view. Between 820 and 831 viewers rated each character.')
const raves = survey('star-wars-survey', '2014', 'Star Wars',
  'Share with a “very” favorable view. Between 826 and 830 viewers rated each character.')
const villains = survey('star-wars-survey', '2014', 'Star Wars',
  'Share with a “very” or “somewhat” unfavorable view. Between 812 and 826 viewers rated each character.')
const strangers = survey('star-wars-survey', '2014', 'Star Wars',
  'Share who said they were unfamiliar with each character. Between 812 and 830 viewers answered.')
const watched = survey('star-wars-survey', '2014', 'Star Wars',
  'Share of 835 people who had seen at least one of the first six films. Multiple picks allowed.')
const lastPlace = survey('star-wars-survey', '2014', 'Star Wars',
  'Share ranking each film sixth out of the first six. 835 or 836 viewers ranked each one.')
const sciFi = survey('star-wars-survey', '2014', 'Sci-fi',
  'Share answering yes. Between 828 and 1,186 people answered each question. ' +
  'Only viewers were asked about Star Wars fandom and the Expanded Universe.')
const dataDebate = survey('comma-survey', '2014', 'Grammar',
  'Share of 1,091 people asked how much they care about the debate.')
const grammar = survey('comma-survey', '2014', 'Grammar',
  'Share choosing each answer. Between 1,059 and 1,099 people answered each question.')
const quakes = survey('san-andreas', '2015', 'Earthquakes',
  'Share choosing each answer. Between 1,006 and 1,013 people answered each question. ' +
  'The “Big One” is a massive, catastrophic earthquake.')
const volcano = survey('san-andreas', '2015', 'Volcanoes',
  'Share of 1,001 people. Another 27% were not at all familiar with it.')
const south = survey('region-survey', '2014', 'US map',
  'Share of 2,528 people who counted each state as part of the South. Multiple picks allowed.')
const midwest = survey('region-survey', '2014', 'US map',
  'Share of 2,778 people who counted each state as part of the Midwest. Multiple picks allowed.')

// YouGov US Ratings, all adults. The live pages roll forward each quarter.
// Popularity is the positive opinion figure, not familiarity or vote share.
function ratings(page, category, prompt, choices) {
  return {
    category, prompt, period: 'US · Q3 2026', rows: Object.entries(choices),
    source: 'YouGov Ratings', url: 'https://yougov.com/en-us/ratings/' + page,
    note: 'US adults with a positive opinion in July–September 2026. Live ratings change.',
  }
}

// Published toplines from outside the US. Figures are quoted as printed in
// each article, never derived. Add only cards whose source states every value.
function world(page, period, category, note) {
  return (prompt, choices) => ({
    category, prompt, period, rows: Object.entries(choices), note,
    source: 'YouGov', url: 'https://yougov.com/' + page,
  })
}
const cuisines = world('en-gb/articles/22632-italian-cuisine-worlds-most-popular', '24 countries · 2019', 'World food',
  'Share who like the cuisine among people who have tried it. More than 25,000 people took part.')
const languages = world('en-gb/articles/55385-how-do-attitudes-to-language-learning-differ-across-europe',
  'Europe · 2026', 'Languages', 'Survey in Britain, Denmark, France, Germany, Italy and Spain.')
const loungers = world('de-de/articles/55420-deutsche-urlauber-und-die-liegenfrage-ist-der-mythos-grosser-als-die-realitat',
  'Europe · 2026', 'By the pool', 'Survey of adults in six countries, July 2026. Between 1,018 and 2,411 people answered in each one.')
const britishDishes = world('en-gb/articles/23758-classic-british-cuisine-ranked-britons', 'Britain · 2019', 'British classics',
  'Share who like each dish among people who have tried it.')
const britishFood = world('en-gb/articles/41659-part-three-favourite-cuisines-and-junk-food', 'Britain · 2022', 'British tastes',
  'Share naming each one a favorite. Multiple picks allowed.')
const britishSnacks = world('en-gb/articles/50393-savory-sweet-or-something-else-british-snack-preferences',
  'Britain · 2024', 'Snack time', 'Survey of 1,000 British adults, July 2024. Multiple picks allowed.')
const tea = world('en-gb/articles/21255-should-milk-go-cup-tea-first-or-last', 'Britain · 2018', 'Tea time',
  'Share of British tea drinkers.')
const india = world('articles/47610-urban-indians-name-indian-as-their-favourite-cuisine-delhi-the-best-place-for-food',
  'India · 2023', 'Eating out', 'Survey of 1,036 adults in India, October 2023. Multiple picks allowed.')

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
  flyers('How often did the most people say they travel by plane?', {
    'Once a year or less': share(633,1040), 'Once a month or less': share(205,1040),
    Never: share(166,1040), 'A few times a month': share(29,1040),
  }),
  opinions('Which airplane opinion did the most people share?', {
    'No reclining if asked not to': share(543,854), 'The window shade is shared': share(495,856),
    'Reclining seats should go': share(259,854), 'Both armrests for the middle': share(119,856),
  }),
  veryRude('Which airplane habit did the most people call very rude?', {
    'Bringing unruly kids': share(351,849), 'Waking you to walk around': share(178,850),
    'Reclining their seat': share(71,854), 'Waking you for the bathroom': share(34,850),
  }),
  smartwatch('How likely were people to check the weather on a smartwatch?', {
    'Very likely': share(362,917), 'Somewhat likely': share(274,917),
    'Very unlikely': share(208,917), 'Somewhat unlikely': share(73,917),
  }),
  over60('Where did the most people aged 60 and over get their forecast?', {
    'Local TV news': share(74,258), 'A favorite website or app': share(45,258),
    'Internet search': share(36,258), Newspaper: share(16,258),
  }),
  separate('How often did couples sleep in separate beds at home?', {
    Never: share(586,1079), 'Every night': share(147,1079),
    'Once a month or less': share(101,1079), 'A few times a week': share(46,1079),
  }),
  apart('Sleeping apart tonight: where did the most people end up?', {
    'A separate bedroom': share(185,482), 'The couch or a chair': share(149,482),
    'Our bed; my partner moves': share(106,482), 'Another bed in the same room': share(12,482),
  }),
  apart('How long into a relationship did separate beds first show up?', {
    'In the first 5 years': share(203,482), '6 to 10 years in': share(88,482),
    '11 to 15 years in': share(64,482), '16 to 20 years in': share(29,482),
  }),
  together('“Separate beds help us stay together.” How did people respond?', {
    'Neither agree nor disagree': share(214,481), 'Strongly disagree': share(114,481),
    'Somewhat disagree': share(62,481), 'Strongly agree': share(43,481),
  }),
  dinner('How did the most people cook the Thanksgiving main dish?', {
    Baked: share(481,974), Roasted: share(378,974), Fried: share(47,974), 'I don’t know': share(17,974),
  }),
  dinner('What kind of cranberry sauce was on the most tables?', {
    Canned: share(502,974), Homemade: share(301,974), 'None at all': share(146,974), 'Something else': share(25,974),
  }),
  menu('What else shared the Thanksgiving table most often?', {
    'Rolls or biscuits': share(766,980), 'Yams or sweet potatoes': share(631,980),
    Cornbread: share(235,980), 'Brussels sprouts': share(155,980),
  }),
  menu('Which vegetable dish made it to the most Thanksgiving dinners?', {
    Carrots: share(242,980), 'Vegetable salad': share(209,980), Squash: share(171,980), Cauliflower: share(88,980),
  }),
  menu('Pie aside, which Thanksgiving dessert answer was most common?', {
    'No other dessert': share(295,980), Cheesecake: share(191,980),
    'Apple cobbler': share(110,980), Fudge: share(43,980),
  }),
  habits('Which Thanksgiving habit got the most yes answers?', {
    'Serving gravy': share(892,974), 'Meeting hometown friends': share(357,951),
    'Going to a Friendsgiving': share(268,951), 'Shopping Black Friday sales': share(224,951),
  }),
  kidsTable('What age cutoff did the most people set for the kids’ table?', {
    '10 or younger': share(518,951), '21 or older': share(165,951), 'Age 12': share(82,951), 'Age 13': share(41,951),
  }),
  foodies('How did the most people rate their knowledge of world food?', {
    Intermediate: share(609,1373), Novice: share(547,1373), Advanced: share(190,1373), Expert: share(27,1373),
  }),
  foodies('How interested were people in food from around the world?', {
    'Some interest': share(651,1373), 'A lot of interest': share(438,1373),
    'Not much interest': share(200,1373), 'No interest at all': share(84,1373),
  }),
  familiar('Which cuisine did the most people know well enough to rate?', {
    Chinese: share(1158,1280), Thai: share(931,1280), Korean: share(579,1280), Ethiopian: share(396,1280),
  }),
  familiar('Which European cuisine were the most people familiar with?', {
    Irish: share(903,1280), Swiss: share(539,1280), Portuguese: share(462,1280), Dutch: share(391,1280),
  }),
  liked('Which cuisine did the biggest share of people like or love?', {
    Mexican: share(883,1222), Chinese: share(688,1158), Indian: share(506,1028), Korean: share(216,579),
  }),
  liked('Which European food had the most people saying “like” or “love”?', {
    French: share(635,1046), Belgian: share(227,474), Swiss: share(214,539), Russian: share(130,553),
  }),
  liked('Which South American cuisine won over the biggest share of people?', {
    Brazilian: share(294,547), Argentine: share(224,470), Chilean: share(183,420), Colombian: share(147,383),
  }),
  liked('Four continents, four cuisines. Which had the most fans?', {
    Thai: share(590,931), Cuban: share(363,713), Ethiopian: share(174,396), Australian: share(172,483),
  }),
  heroes('Which Star Wars character did the most viewers like?', {
    'Luke Skywalker': share(771,831), 'Anakin Skywalker': share(514,823),
    'Lando Calrissian': share(365,820), 'Jar Jar Binks': share(242,821),
  }),
  raves('Which Star Wars character got the most top marks?', {
    'Han Solo': share(610,829), 'R2-D2': share(562,830), 'C-3PO': share(474,827), 'Darth Vader': share(310,826),
  }),
  villains('Which Star Wars character did the most viewers dislike?', {
    'Jar Jar Binks': share(306,821), 'Darth Vader': share(251,826),
    'Emperor Palpatine': share(192,814), 'Boba Fett': share(141,812),
  }),
  strangers('Which Star Wars character were the most viewers unfamiliar with?', {
    'Padmé Amidala': share(164,814), 'Boba Fett': share(132,812),
    'Anakin Skywalker': share(52,823), 'R2-D2': share(10,830),
  }),
  watched('Which Star Wars movie had the most viewers already seen?', {
    'The Empire Strikes Back': share(758,835), 'The Phantom Menace': share(673,835),
    'A New Hope': share(607,835), 'Revenge of the Sith': share(550,835),
  }),
  lastPlace('Which Star Wars movie did the most viewers rank dead last?', {
    'Revenge of the Sith': share(217,835), 'The Phantom Menace': share(168,835),
    'Attack of the Clones': share(102,836), 'The Empire Strikes Back': share(41,836),
  }),
  sciFi('Which sci-fi statement got the biggest share of yeses?', {
    'I’ve seen a Star Wars movie': share(936,1186), 'I’m a Star Wars fan': share(552,836),
    'I’m a Star Trek fan': share(427,1068), 'I know the Expanded Universe': share(213,828),
  }),
  men('How often did the most men try to pay on a date?', {
    Always: 49, Often: 25, Sometimes: 16, Never: 7,
  }),
  men('How often did the most men work out?', {
    Sometimes: 32, Rarely: 28, Often: 21, 'Never, but open to it': 10,
  }),
  men('How often did the most men watch sports?', {
    Often: 38, Sometimes: 25, Rarely: 18, 'Never, and not open to it': 13,
  }),
  men('How manly did the most men say they feel?', {
    'Somewhat masculine': 46, 'Very masculine': 37, 'Not very masculine': 11, 'Not at all masculine': 5,
  }),
  men('What did the most men say they never do and aren’t open to?', {
    'Getting in a physical fight': 50, 'Hugging male friends': 22, 'Watching sports': 13, Crying: 9,
  }),
  men('Which daily worry was shared by the most men?', {
    'Their weight': 54, 'Their physical health': 49, 'Providing for family': 32, 'Clothing or style': 18,
  }),
  dataDebate('How much did people care whether “data” is singular or plural?', {
    'Not much': share(403,1091), Some: share(352,1091), 'Not at all': share(203,1091), 'A lot': share(133,1091),
  }),
  grammar('Which grammar statement fit the most people?', {
    'I’d write “the data is”': share(865,1093), 'Grammar is very important': share(688,1059),
    'I’ve heard of Oxford commas': share(655,1099), 'I’ve wondered about “data”': share(544,1091),
  }),
  quakes('Which earthquake statement fit the most people?', {
    'I’ve felt an earthquake': share(646,1006), 'I’ll live to see the Big One': share(436,1013),
    'We’ve prepared for a quake': share(218,1006), 'Quakes worry me a lot': share(107,1013),
  }),
  volcano('How well did people know the Yellowstone supervolcano?', {
    'Somewhat familiar': share(280,1001), 'Not so familiar': share(219,1001),
    'Very familiar': share(139,1001), 'Extremely familiar': share(93,1001),
  }),
  south('Which state did the most people place in the American South?', {
    Georgia: share(2276,2528), Louisiana: share(2115,2528), Florida: share(1793,2528), Texas: share(1426,2528),
  }),
  south('On the edge of the American South, which state got the most votes?', {
    Kentucky: share(1319,2528), 'West Virginia': share(710,2528),
    Oklahoma: share(477,2528), 'New Mexico': share(295,2528),
  }),
  midwest('Which state did the most people place in the American Midwest?', {
    Iowa: share(1986,2778), Indiana: share(1825,2778), Wisconsin: share(1649,2778), Ohio: share(1494,2778),
  }),
  candy('Which chocolate bar won the biggest share of its matchups?', {
    'Milky Way': 73.1, '3 Musketeers': 67.6, 'Hershey’s Milk Chocolate': 56.5, Mounds: 47.8,
  }),
  candy('Which sugary candy had the best win rate?', {
    Nerds: 55.4, Gobstopper: 46.8, Runts: 42.8, 'Fun Dip': 39.2,
  }),
  candy('Which hard candy was the toughest opponent?', {
    'Tootsie Pop': 49, Lemonhead: 39.1, 'Ring Pop': 35.3, Jawbusters: 28.1,
  }),
  candy('Which chewy candy was hardest to beat?', {
    Airheads: 52.3, 'Mike and Ike': 46.4, 'Laffy Taffy': 41.4, 'Super Bubble gum': 27.3,
  }),
  candy('Which caramel treat had the best win rate?', {
    Rolo: 65.7, 'Milk Duds': 55.1, 'Werther’s Original': 41.9, 'Sugar Babies': 33.4,
  }),
  candy('Which bite-size chocolate won the biggest share of votes?', {
    'Reese’s Pieces': 73.4, 'Peanut M&M’s': 69.5, 'Junior Mints': 57.2, Whoppers: 49.5,
  }),
  candy('Which sour candy came out on top?', {
    'Sour Patch Kids': 59.9, 'Haribo Sour Bears': 51.4, 'Trolli Sour Bites': 47.2, Warheads: 39,
  }),
  candy('Which old-school candy held up best in a vote?', {
    'Smarties candy rolls': 46, 'Pixy Stix': 37.7, 'Root Beer Barrels': 29.7, 'Boston Baked Beans': 23.4,
  }),
  cuisines('Around the world, which cuisine was liked by the most people who tried it?', {
    Italian: 84, Chinese: 78, Japanese: 71, Peruvian: 32,
  }),
  cuisines('Where did the most people say they like Italian food?', {
    Italy: 99, Spain: 94, France: 92, China: 59,
  }),
  cuisines('Where was British food the biggest hit?', {
    Britain: 91, Singapore: 76, Australia: 71, Japan: 20,
  }),
  cuisines('Where did Chinese food have the most fans?', {
    China: 95, Singapore: 94, 'Hong Kong': 91, 'Saudi Arabia': 54,
  }),
  languages('Where can the most people hold a conversation in another language?', {
    Denmark: 74, Germany: 54, Spain: 47, Britain: 21,
  }),
  languages('Where did the most people without a second language want to learn one?', {
    Italy: 90, Germany: 77, Britain: 75, France: 73,
  }),
  loungers('Who hogs sunloungers with towels? Which country blamed itself the most?', {
    Germany: 51, Britain: 46, Spain: 33, France: 22,
  }),
  loungers('Where did the most pool regulars admit to saving a sunlounger with a towel?', {
    Italy: 45, Denmark: 42, Germany: 38, Britain: 33,
  }),
  world('fr-fr/articles/50444-les-repas-un-reflet-saisissant-des-differences-culturelles', '12 countries · 2024', 'Dinner time',
    'Survey of 13,734 adults in 12 countries, May 2024.')('Where do the most people watch something while eating dinner?', {
    Spain: 81, Australia: 74, Italy: 72, Germany: 49,
  }),
  world('en-gb/articles/52005-what-superpower-would-britons-pick', 'Britain · 2025', 'Superpowers',
    'People answered in their own words. Time travel tied with teleportation.')('Which superpower did the most Britons pick?', {
    Invisibility: 19, Flight: 15, Teleportation: 7, Healing: 6,
  }),
  world('en-gb/articles/55804-what-is-britains-national-dish', 'Britain · 2026', 'British classics',
    'People answered in their own words. Survey in October 2026.')('What did the most Britons call their national dish?', {
    'Fish and chips': 49, 'Roast dinner': 24, 'Chicken tikka masala': 3, 'Bangers and mash': 1,
  }),
  world('en-gb/articles/56171-the-yougov-meal-deal-experiment-what-mains-snacks-and-drinks-win-most-across-meal-deal-match-ups',
    'Britain · 2026', 'Meal deals', 'Share of match-ups won by a meal deal with this item. 14,268 adults each chose between random pairs, or neither.',
  )('Which item helped a British supermarket meal deal win most often?', {
    'Roast chicken sandwich': 43, 'Still water': 37, 'Ready salted chips': 35, 'Red Bull': 17,
  }),
  britishDishes('Which British dish did the most people who tried it like?', {
    'Yorkshire puddings': 85, 'Sausages and mash': 76, 'Laverbread (seaweed)': 20, 'Jellied eels': 6,
  }),
  britishDishes('Which British sweet treat won over the most tasters?', {
    Scones: 85, 'Victoria sponge cake': 81, 'Sticky toffee pudding': 73, 'Deep-fried Mars bar': 22,
  }),
  britishFood('Which cuisine did the most Britons call a favorite?', {
    Italian: 51, Chinese: 46, British: 43, Indian: 41,
  }),
  britishFood('Which of these cuisines was the most popular in Britain?', {
    Mexican: 13, Thai: 12, American: 11, French: 5,
  }),
  britishFood('Which junk food did the most Britons call a favorite?', {
    Chocolate: 37, 'Potato chips': 32, 'Takeout pizza': 31, Hamburgers: 18,
  }),
  britishSnacks('What mattered to the most Britons when trying a new snack?', {
    Taste: 74, Ingredients: 50, 'Nutritional value': 41, Packaging: 18,
  }),
  britishSnacks('Which snack flavor combination appealed to the most Britons?', {
    'Sweet and smoky': 62, 'Spicy and cool': 45, 'Salty and umami': 42, 'Spicy and fruity': 39,
  }),
  tea('Which age group was most likely to pour the milk in before the tea?', {
    '65 and over': 32, '50 to 64': 24, '25 to 49': 15, '18 to 24': 4,
  }),
  tea('Which answer was the most common for favorite British tea brand?', {
    'Yorkshire Tea': 25, 'PG Tips': 22, Tetley: 16, 'No favorite, or not sure': 7,
  }),
  india('Which fast food chain did the most people in India call a favorite?', {
    'McDonald’s': 46, KFC: 42, 'Pizza Hut': 27, 'Burger King': 24,
  }),
  india('Which coffee or tea chain was the most popular in India?', {
    Starbucks: 50, Barista: 20, 'Costa Coffee': 14, 'Chai Sutta Bar': 13,
  }),
  {
    prompt: 'What did the most Europeans see as a main benefit of learning a language?',
    period: 'EU · 2023', category: 'Languages', source: 'European Commission',
    rows: Object.entries({
      'Working in another country': 51, 'Understanding other cultures': 45,
      'Using it on vacation abroad': 42, 'Using it at work': 40,
    }),
    note: 'Nearly 27,000 people in 27 EU countries, September–October 2023. Multiple picks allowed.',
    url: 'https://education.ec.europa.eu/news/europeans-strive-toward-multilingualism-and-value-language-diversity-according-to-latest-eurobarometer',
    license: 'https://creativecommons.org/licenses/by/4.0/',
  },
]
