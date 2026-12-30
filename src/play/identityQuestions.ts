// Pick a conversation starter using only the public category. Each set
// starts with a broad question and two follow-ups for a yes or a no.
export const conversation:Record<string,string[]> = {
  Animals:[
    'Do I live in water?', 'Can I breathe underwater?', 'Do I have four legs?',
    'Could I fit in a shoebox?', 'Do I have wings?', 'Would you see me on a farm?',
    'Do I have fur?', 'Could you keep me as a pet?',
  ],
  Jobs:[
    'Do I wear a uniform?', 'Do I keep people safe?', 'Do I work at a desk?',
    'Do I work outdoors?', 'Would I work a night shift?', 'Do I use tools?',
    'Do I travel for work?', 'Would a child know what I do?',
  ],
  'Bands & Duos':[
    'Did we form before 2000?', 'Were we big in the ’70s?', 'Did we start as teenagers?',
    'Are there only two of us?', 'Are we from Europe?', 'Do we have a lead guitarist?',
    'Do we dance in sync?', 'Is there a number in our name?',
  ],
  Music:[
    'Am I known for singing?', 'Have I sung in a band?', 'Do I play the piano?',
    'Am I known by one name?', 'Was I famous before 2000?', 'Have I rapped on a hit?',
    'Have I acted in a movie?', 'Am I from the US?',
  ],
  Celebrities:[
    'Do I host a show?', 'Do I interview other celebrities?', 'Am I known for making videos?',
    'Do I make people laugh?', 'Am I famous for cooking?', 'Do I go by a nickname?',
    'Did I get famous online?', 'Do I have a famous family?',
  ],
  'Historical Figures':[
    'Was I alive in the 1900s?', 'Have I been on TV?', 'Did I live before 1500?',
    'Did I lead a country?', 'Would I have worn a crown?', 'Did I explore new places?',
    'Am I linked to a war?', 'Was I born in Europe?',
  ],
  'Writers & Artists':[
    'Did I write books?', 'Did I invent a famous character?', 'Did I paint portraits?',
    'Was I alive in the 1900s?', 'Was I born in Europe?', 'Is my work in a museum?',
    'Has my work inspired a movie?', 'Did I use a pen name?',
  ],
  'Scientists & Inventors':[
    'Did I invent a device?', 'Could you use it at home?', 'Did I study living things?',
    'Did I work with computers?', 'Was I alive in the 1900s?', 'Did I study space?',
    'Did I win a Nobel Prize?', 'Is something named after me?',
  ],
  'Film Directors':[
    'Have I directed a sequel?', 'Have I directed three films in a series?', 'Have I made a horror film?',
    'Have I directed an animated film?', 'Have I acted in my own movies?', 'Have I won an Oscar?',
    'Did I direct a film before 1990?', 'Am I known for sci-fi?',
  ],
  'Movie Celebrities':[
    'Have I played a superhero?', 'Have I worn a mask on screen?', 'Have I played a villain?',
    'Have I won an Oscar?', 'Am I known for comedies?', 'Have I voiced a cartoon?',
    'Was I a child actor?', 'Have I starred in a sequel?',
  ],
  'TV Stars':[
    'Am I known for a comedy series?', 'Do I play a parent?', 'Do I solve crimes on screen?',
    'Have I hosted a show?', 'Was I on TV before 2000?', 'Have I starred in a movie?',
    'Do I play a superhero?', 'Am I known for a catchphrase?',
  ],
  NBA:[
    'Have I won an NBA title?', 'Did I win more than one?', 'Have I reached the Finals?',
    'Have I played for the Lakers?', 'Am I known for threes?', 'Was I a pro before 2000?',
    'Was I drafted first overall?', 'Have I played center?',
  ],
  Olympians:[
    'Do I compete in winter sports?', 'Do I wear skates?', 'Do I race on foot?',
    'Does my sport involve water?', 'Do I compete on a team?', 'Do judges give me a score?',
    'Have I won multiple golds?', 'Do I use a ball?',
  ],
  Sports:[
    'Do I play a team sport?', 'Is there a goal on the field?', 'Do I race against a clock?',
    'Do I use a racket?', 'Could I compete indoors?', 'Do I wear a helmet?',
    'Do I compete at the Olympics?', 'Does my sport use a ball?',
  ],
  Football:[
    'Have I played in a World Cup final?', 'Have I lifted the trophy?', 'Have I won a European title?',
    'Do I play up front?', 'Have I played in Spain?', 'Am I known by one name?',
    'Have I captained my country?', 'Am I known for free kicks?',
  ],
  Folklore:[
    'Do I have magical powers?', 'Can I change my shape?', 'Has someone put a spell on me?',
    'Am I royalty?', 'Do I live in a forest?', 'Am I an animal?',
    'Am I the villain?', 'Do I wear something famous?',
  ],
  Literature:[
    'Am I human?', 'Am I a child?', 'Am I an animal?',
    'Do I solve mysteries?', 'Can I use magic?', 'Do I have a sidekick?',
    'Is my name in the book title?', 'Has someone played me in a film?',
  ],
  Myths:[
    'Am I a god?', 'Do I control a force of nature?', 'Am I a monster?',
    'Can I fly?', 'Am I from Greek mythology?', 'Do I have a famous weapon?',
    'Am I linked to the sea?', 'Am I part animal?',
  ],
}

export const fallbackQuestions = [
  'Am I alive?', 'Am I a real person?', 'Have I been on TV?', 'Am I known by one name?',
  'Do I wear a costume?', 'Am I known for music?', 'Am I a hero?', 'Could I be in a history book?',
]
