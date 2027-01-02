// A search such as "chemistry" names a category inside a game. Hosting the
// game from those results starts with that category.
/** @type {[words:string, quiz:string, identity?:string][]} */
const subjects=[
  ['science','Science','Scientists & Inventors'],
  ['chemistry','Chemistry'],
  ['biology|human body|anatomy','Human body'],
  ['nature','Nature'],
  ['animals|animal|wildlife','Animals','Animals'],
  ['dogs|dog','Dogs'],
  ['history','History','Historical Figures'],
  ['geography|countries|world','World'],
  ['capitals|capital cities','Capitals'],
  ['flag|flags|world flags|national flags','Flags'],
  ['country outlines|country shapes|outlines|silhouettes|country maps|maps','Country outlines'],
  ['travel','World travel'],
  ['books|literature|novels','Literature','Literature'],
  ['movies|movie|films|film|cinema','Movies','Movie Celebrities'],
  ['oscars','Oscars'],
  ['tv|tv shows|television|series','TV shows','TV Stars'],
  ['music','Music','Music'],
  ['video games|video game|gaming','Video games'],
  ['food|cooking','Food'],
  ['sports|sport','Sport','Sports'],
  ['football|soccer','Football','Football'],
  ['nba|basketball','NBA','NBA'],
  ['formula 1|f1','Formula 1'],
  ['olympics','Olympics','Olympians'],
  ['general knowledge','General knowledge'],
  ['odd but true|weird facts|fun facts','Odd but true'],
  ['mythology|myths','','Myths'],
  ['folklore|legends','','Folklore'],
  ['actors|actresses','','Movie Celebrities'],
  ['authors|writers|artists','','Writers & Artists'],
  ['celebrities|celebrity','','Celebrities'],
]

/** @type {Map<string, [string,string?]>} */
const byWord=new Map()
for(const [words,quiz,identity] of subjects){
  for(const word of words.split('|'))byWord.set(word,[quiz,identity])
}

/** @param {string} game @param {string} text normalized search text */
export function searchedTopic(game,text){
  const subject=byWord.get(text)
  return (game==='quiz'||game==='vault'?subject?.[0]:game==='identity'?subject?.[1]:undefined)||undefined
}

export const searchedSubjects=[...byWord.keys()]
