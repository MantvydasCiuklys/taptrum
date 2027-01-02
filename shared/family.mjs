// Family mode is opt-in. Newly released games and topical packs have to be
// included here before the picker, suggestions and server will offer them.
const trivia = [
  'Family', 'Animals', 'Books', 'Capitals', 'Chemistry', 'Country outlines', 'Dogs', 'Everyday objects', 'Flags',
  'Food', 'Football', 'Islands', 'Jobs', 'Landmarks', 'Language', 'Mountains & lakes',
  'Nature', 'NBA', 'Olympics', 'Plants & materials', 'Puzzles', 'Science', 'Sport',
  'Vocabulary', 'World', 'World cities', 'World food', 'World travel',
]
const topics = {
  // These voting games use dedicated family cards. Seasonal topics and
  // player-authored cards stay out of family rooms.
  likely: [], dilemma: [], readroom: [],
  quiz: trivia,
  vault: trivia,
  flip: ['Actions', 'Animals', 'Objects', 'Sports', 'Food & drink', 'Games & toys', 'Jobs',
    'Music & dance', 'Perfect pairs', 'Places', 'World tour'],
  draw: ['Animals', 'Art & music', 'At home', 'Food & drink', 'Junior', 'Nature',
    'Out & about', 'People & fantasy', 'Silly scenes', 'Sports & toys', 'Tools & tech',
    'Quick moves', 'School days', 'Time to party', 'Wheels & wings'],
  imposter: ['Around the house', 'Around town', 'At school', 'At the fair', 'Birds',
    'Camping', 'Cities', 'Fruit', 'Getting around', 'In the garden', 'In the kitchen',
    'Jobs', 'Little joys', 'Midnight snacks', 'Music', 'Myth and magic', 'On the farm',
    'On the menu', 'On vacation', 'Pet antics', 'Sea life', 'Space', 'Sports',
    'Superpowers', 'Sweet treats', 'The great outdoors', 'Things you hear', 'Tools',
    'Toys and games', 'Vegetables', 'Wild animals', 'Wild weather', 'World landmarks',
    'Arcade night', 'At a concert', 'At the gym', 'Beach day', 'Costume party', 'Creature features',
    'In a castle', 'Road trips'],
  identity: ['Animals', 'Jobs', 'Folklore', 'Football', 'Scientists & Inventors',
    'Sports', 'Olympians', 'NBA', 'Writers & Artists'],
  intro: ['Classical · 1700s', 'Classical · 1800s', 'Folk & traditional', 'Holiday favorites', 'Sing-alongs'],
  atlas: ['Africa', 'Asia', 'Europe', 'North America', 'Oceania', 'South America'],
}
const allowed = new Set([
  ...Object.keys(topics), 'wake', 'callback', 'link', 'bid', 'beacon', 'bags',
  'bank', 'lift', 'picture', 'signal', 'interval', 'recall', 'market', 'circuit',
  'mix', 'press', 'mosaic', 'shelf', 'lens', 'sky', 'cross', 'taxi', 'shop',
  'brain', 'receipt', 'potato', 'alibi', 'auction', 'story',
])

export const isFamilyGame = id => allowed.has(id)
export const isFamilyTopic = (id, topic) => isFamilyGame(id) &&
  (!Object.hasOwn(topics, id) || topics[id].includes(topic))
export const roomAllows = (room, game) => !room.family || isFamilyGame(game)
