import type {Game} from './protocol'

// How a game feels to play. inPerson needs everybody in one place or on one speaker.
type Trait='typing'|'talking'|'audio'|'personal'|'visual'|'spotlight'|'inPerson'
export type SectionTitle='Just added'|'Quick rounds'|'Get to know each other'|'Trivia & guessing'|'Bluff & deduce'|'Draw, act & improvise'|'Word games'|'Music'|'Teamwork & strategy'
type Info={
  // The tile's one-line pitch.
  line:string
  section:SectionTitle
  // Classify the standard game, not a custom deck.
  traits:Trait[]
  // Words a group might actually say while picking a game.
  search:string
}

// Everything the library needs to know about a game. Sections list their games in this order,
// so put a new game first in its section. Newest games belong in Just added.
export const gameInfo:Record<Game,Info>={
  // Just added
  potato:{
    line:'Tap the match. Pass the heat.',
    section:'Just added',traits:[],
    search:'hot potato bomb tap category quick pass speed elimination timed reaction handoff',
  },
  alibi:{
    line:'Test two suspects on their alibi.',
    section:'Just added',traits:[],
    search:'two suspects detective interrogation stories crime secret roles lie friends questions match bluff social deduction',
  },
  brain:{
    line:'Write two clues. Keep the matches.',
    section:'Just added',traits:['typing'],
    search:'same brain two clues hints matching duplicate answers team word association guess same mind match',
  },
  soundbooth:{
    line:'Make a sound effect. Vote for the best take.',
    section:'Just added',traits:['audio','spotlight'],
    search:'sound effects mouth noises recording microphone voice dubbing audio sounds vote funny',
  },
  auction:{
    line:'Bid live. Know when to walk away.',
    section:'Just added',traits:[],
    search:'auction bid bidding mystery box items clues hidden value coins strategy secret price',
  },
  story:{
    line:'Hide a word in a shared story.',
    section:'Just added',traits:['typing'],
    search:'one word story storytelling improv chain hidden goals creative objectives secret funny',
  },
  receipt:{
    line:'Fake a price. Spot the real one.',
    section:'Just added',traits:['typing'],
    search:'odd receipt real price guess cost estimation shopping numbers fake bids bluff funny facts',
  },
  frame:{
    line:'Draw it. Bluff a title. Spot the real one.',
    section:'Just added',traits:['typing','visual'],
    search:'frame job drawing draw sketch art gallery picture caption fake title lie bluff doodle painting guess the real title funny',
  },
  echo:{
    line:'One-word clues. Matches vanish.',
    section:'Just added',traits:['typing'],
    search:'no echo one word clue guess secret word duplicate cancel same hint write unique association',
  },
  flip:{
    line:'Phone to forehead. Guess from clues.',
    section:'Just added',traits:['talking','spotlight','inPerson'],
    search:'forehead heads up headups headsup charades reverse guess clues tilt one phone pass and play accents voices impressions movies celebrities animals sports',
  },
  // Quick rounds
  dilemma:{
    line:'Pick a side and see who agrees with you.',
    section:'Quick rounds',traits:['personal'],
    search:'would you rather either or preferences choices this or that 50 50 voting poll',
  },
  interval:{
    line:'Hold a button until you think time’s up.',
    section:'Quick rounds',traits:['visual'],
    search:'timing reaction timer stopwatch hold release reflex concentration speed',
  },
  wake:{
    line:'Catch a wake to sail 12 spaces.',
    section:'Quick rounds',traits:['visual'],
    search:'wake race racing boats ferry regatta speed sailing speedboat catch up boost strategy drafting cards simultaneous prediction',
  },
  recall:{
    line:'Tap the tiles in the order they lit up.',
    section:'Quick rounds',traits:['visual'],
    search:'memory remember sequence tiles lights order pattern speed',
  },
  bank:{
    line:'Bounce your puck closest to the bullseye.',
    section:'Quick rounds',traits:['visual'],
    search:'puck aim mini golf air hockey slide target curling shuffleboard ricochet bank shot bounce pool trick shots physics angle power',
  },
  lift:{
    line:'Risk the rooftop or play it safe in the lobby.',
    section:'Quick rounds',traits:['visual'],
    search:'risk bluff capacity crowd push your luck elevator greed betting secret simultaneous choose strategy jackpot chances',
  },
  // Get to know each other
  likely:{
    line:'Vote for the friend who fits best.',
    section:'Get to know each other',traits:['personal'],
    search:'who most likely to whos nomination friends vote voting icebreaker icebreakers ice breaker breakers coworkers office team building',
  },
  mood:{
    line:'Guess where a friend will drop their pin.',
    section:'Get to know each other',traits:['personal'],
    search:'friendship predict rate vibe mood pin map where would friends guess opinion preferences spectrum scale wavelength couples date night',
  },
  whosaid:{
    line:'Match each surprising fact to a friend.',
    section:'Get to know each other',traits:['typing','personal'],
    search:'anonymous facts about me stories friends icebreaker icebreakers ice breaker breakers coworkers office team building',
  },
  spotlight:{
    line:'Guess how a friend answered a question.',
    section:'Get to know each other',traits:['personal'],
    search:'friendship quiz who knows me best know friends bff couples date night hot seat predictions preferences would',
  },
  tales:{
    line:'Tell two truths and a lie. Can you fool everyone?',
    section:'Get to know each other',traits:['talking','personal','spotlight'],
    search:'two truths and a lie 2 truths 1 lie two lies truth lying stories icebreaker icebreakers ice breaker breakers ice breaker get to know personal friends bluff speaking spoken story guess coworkers office team building',
  },
  readroom:{
    line:'Predict how many friends secretly said yes.',
    section:'Get to know each other',traits:['personal'],
    search:'never have i ever secrets confessions done preferences',
  },
  rank:{
    line:'Rank four objects and debate the biggest split.',
    section:'Get to know each other',traits:['talking'],
    search:'ranking debate arguing discussion tier list order opinions convincing persuasion vote anonymous scenario objects change mind',
  },
  spotted:{
    line:'Play bingo with things happening at the party.',
    section:'Get to know each other',traits:['talking','inPerson'],
    search:'family party bingo three in a row 3 grid line background dinner drop in ambient observation notice listen conversation slow cozy reunion',
  },
  // Trivia & guessing
  quiz:{
    line:'Race to tap the right answer.',
    section:'Trivia & guessing',traits:[],
    search:'family kids children junior odd but true weird facts fun surprising strange unusual nba basketball football soccer olympics formula 1 f1 books movies geography capitals technology animals quizzes quiz questions general knowledge multiple choice history sports sport music food drink world travel movie cinema television puzzles science language chemistry biology physics space nature plants dogs literature words flags cooking tv shows series oscars directors video games cars tennis dance pop culture facts speed',
  },
  identity:{
    line:'Ask yes-or-no questions to guess your name.',
    section:'Trivia & guessing',traits:['typing','talking'],
    search:'nba historical figures movie celebrities tv stars scientists famous celebrity people person characters guess who name clues film directors olympians bands duos musicians jobs occupations animals actors singers authors artists writers mythology myths folklore legends literature sports football',
  },
  atlas:{
    line:'Pin a city on the map. Closest pin wins.',
    section:'Trivia & guessing',traits:[],
    search:'geography cities capital capital city capitals cities world map countries geoguess guessing places atlas travel globetrotter pin',
  },
  vault:{
    line:'Risk the pot on the answer you trust most.',
    section:'Trivia & guessing',traits:[],
    search:'family kids children junior odd but true weird facts fun surprising strange unusual nba basketball history science team quiz trivia trust questions wager bank vote gamble risk reward pot streak cooperative specialist knowledge',
  },
  estimate:{
    line:'Guess the number. Close answers score too.',
    section:'Trivia & guessing',traits:['typing'],
    search:'how much many price numbers closest numerical facts',
  },
  timeline:{
    line:'Put four events in order, oldest first.',
    section:'Trivia & guessing',traits:[],
    search:'history dates years order events chronological',
  },
  poll:{
    line:'Guess how real people ranked four answers.',
    section:'Trivia & guessing',traits:[],
    search:'guess rank sort popularity real survey polls opinions answers percent statistics crowd family feud',
  },
  buzzer:{
    line:'Ask your own questions. Phones become buzzers.',
    section:'Trivia & guessing',traits:['talking','spotlight'],
    search:'buzzer buzz button fastest finger first custom quiz host trivia master score keeper scoreboard teams your questions live game show general knowledge speed',
  },
  lens:{
    line:'Identify objects from extreme close-ups.',
    section:'Trivia & guessing',traits:['visual'],
    search:'photo quiz picture pictures close up closeup zoom in out warmup warm up arrivals detail eyes hidden observation objects drop in early cooperative kids family quiet',
  },
  // Bluff & deduce
  imposter:{
    line:'Spot who’s bluffing about the word.',
    section:'Bluff & deduce',traits:['talking','spotlight'],
    search:'impostor undercover who is the imposter secret traitor spy lie lying hidden roles deception social deduction odd one out',
  },
  parcel:{
    line:'Find the thief in the night shift.',
    section:'Bluff & deduce',traits:['talking'],
    search:'social deduction hidden roles spy detective werewolf mafia sabotage traitor mystery liar rogue inspector parcel thief stolen route alibi night',
  },
  train:{
    line:'Compare witness clues to solve a train mystery.',
    section:'Bluff & deduce',traits:['talking'],
    search:'whodunit detective mystery suspects evidence deduction social investigation puzzle logic cooperative co op coop train station clue solve escape room',
  },
  museum:{
    line:'Write a fake museum label. Spot the real one.',
    section:'Bluff & deduce',traits:['typing'],
    search:'obscure odd object invent fake definitions meanings dictionary word uses trick funny facts museum lie bluff believable',
  },
  table:{
    line:'Trade seats to unite or split up a secret pair.',
    section:'Bluff & deduce',traits:['talking'],
    search:'secret role hidden roles allies seat swap trade negotiate negotiation deal dinner bluff talk strategy',
  },
  edit:{
    line:'Sneak a lie into a true story and defend it.',
    section:'Bluff & deduce',traits:['talking','spotlight'],
    search:'lying fib fake fact spot lies bluff story trick friends detective',
  },
  market:{
    line:'Pool your clues to find one market stall.',
    section:'Bluff & deduce',traits:['talking'],
    search:'market puzzle co-op cooperative coop pair partner two players map deduction team mystery',
  },
  bid:{
    line:'Outbid friends without overpaying.',
    section:'Bluff & deduce',traits:[],
    search:'sealed bids hidden secret auction bidding gavel coins buy items strategy shopping value profit bluff',
  },
  // Draw, act & improvise
  draw:{
    line:'Draw a word for friends to guess.',
    section:'Draw, act & improvise',traits:['typing'],
    search:'family kids children junior silly scenes animals doodle draw drawing pictures art sketching artist guess the drawing',
  },
  mime:{
    line:'Act out a prompt without making a sound.',
    section:'Draw, act & improvise',traits:['talking','spotlight','inPerson'],
    search:'charades acting mime silently actions',
  },
  callback:{
    line:'Describe it now. Mime it later.',
    section:'Draw, act & improvise',traits:['talking','spotlight','inPerson'],
    search:'charades act acting memory gestures recall animal guessing scene describe improv mime fishbowl celebrity party two passes',
  },
  relay:{
    line:'Pass drawings and captions around the room.',
    section:'Draw, act & improvise',traits:['typing'],
    search:'drawing draw telephone whispers chain story captions sketches doodle art',
  },
  photo:{
    line:'Find a photo that fits. Vote for a favorite.',
    section:'Draw, act & improvise',traits:['personal','visual'],
    search:'pictures photos camera roll gallery competition challenge photo contest anonymous voting selfie',
  },
  picture:{
    line:'Rebuild a picture by ear.',
    section:'Draw, act & improvise',traits:['talking','visual','spotlight'],
    search:'same picture match layout tiles grid icons shapes describe listen voice build recreate teamwork puzzle co op communication pictures drawing',
  },
  plot:{
    line:'Tell a story using pictures your friends pick.',
    section:'Draw, act & improvise',traits:['talking','visual','spotlight'],
    search:'storytelling any language picture game story chain tell stories make believe role play improv characters twist illustrate vote pictures family creative',
  },
  jobs:{
    line:'Pitch a strange new use for an object nearby.',
    section:'Draw, act & improvise',traits:['talking','spotlight'],
    search:'improv pitch sell object items presentation public speaking icebreaker icebreakers ice breaker breakers advertisement sales product performance',
  },
  // Word games
  sync:{
    line:'Try to type the same word as your friends.',
    section:'Word games',traits:['typing'],
    search:'matching minds think alike word association categories same answer mind reading',
  },
  describe:{
    line:'Give clues without saying three banned words.',
    section:'Word games',traits:['talking','spotlight'],
    search:'clues banned forbidden words wordplay describing speaking',
  },
  punchline:{
    line:'Write a joke and vote for the funniest reply.',
    section:'Word games',traits:['typing'],
    search:'funny jokes comedy writing witty one liners fill in blank captions anonymous',
  },
  link:{
    line:'Match a clue to two places.',
    section:'Word games',traits:['typing'],
    search:'link the pair secret clue writing ideas connect match association words hints pairs locations places riddle guessing',
  },
  dub:{
    line:'Write the missing line in a short scene.',
    section:'Word games',traits:['typing'],
    search:'someone say something sounds sound effects dubbing movie film animation video clip voice captions voiceover jokes writing funny lines',
  },
  bill:{
    line:'Make up movie titles and match them to posters.',
    section:'Word games',traits:['typing'],
    search:'movie title film posters cinema captains pictures clues association 2 teams two teams versus team vs team compete groups guess',
  },
  circuit:{
    line:'Link nine words by their last and first letters.',
    section:'Word games',traits:[],
    search:'race letters word chain connect spelling path logic tiles puzzle solo',
  },
  cross:{
    line:'Say a word to claim a square. Get three in a row.',
    section:'Word games',traits:['talking','spotlight'],
    search:'word grid letters alphabet 2 teams two teams versus team vs team spoken categories any language custom topics tic tac toe noughts crosses lines initials',
  },
  // Music
  intro:{
    line:'Name the tune from a few notes.',
    section:'Music',traits:['audio','inPerson'],
    search:'playlist local hits decades mp3 music guess song musical instruments sound audio melody tunes genre classical eras notes listening',
  },
  setlist:{
    line:'Hum a song and see who recognizes it.',
    section:'Music',traits:['talking','spotlight'],
    search:'singing karaoke sing name that tune hum humming music songs international any language listening challenge melody',
  },
  mix:{
    line:'Listen twice to spot the missing instrument.',
    section:'Music',traits:['audio','inPerson'],
    search:'music tunes rhythm audio sound original songs instrument drums bass piano synth listening beat ear',
  },
  // Teamwork & strategy
  signal:{
    line:'Call out a symbol and listen for your name.',
    section:'Teamwork & strategy',traits:['talking','visual'],
    search:'communication teamwork co op coop cooperative group symbols listening',
  },
  beacon:{
    line:'Guide one beam with your mirrors.',
    section:'Teamwork & strategy',traits:['visual'],
    search:'cooperative visual team puzzle angle light mirrors reflect laser beam star logic escape room quiet strategy together',
  },
  taxi:{
    line:'Work together to drive one taxi across town.',
    section:'Teamwork & strategy',traits:['talking'],
    search:'cab driving car racing co op cooperative team driver steering navigator road city directions',
  },
  bags:{
    line:'Tag the right bags together.',
    section:'Teamwork & strategy',traits:['talking','visual'],
    search:'baggage check suitcases airport luggage travel conveyor belt visual puzzle coordination all together teamwork fast observation co-op spotting',
  },
  sky:{
    line:'Play cards in silence to match three symbols.',
    section:'Teamwork & strategy',traits:['visual'],
    search:'silent cards quiet cooperative team puzzle classic numbers higher highest card game logic symbol group co-op teamwork strategy playing cards',
  },
  shop:{
    line:'Keep one item and pass the rest to a neighbor.',
    section:'Teamwork & strategy',traits:['visual'],
    search:'draft drafting item tray shop market store prices card pass trading gifts strategy collection sets match pair objects visual',
  },
  shelf:{
    line:'Study nine objects, then answer from memory.',
    section:'Teamwork & strategy',traits:['visual'],
    search:'visual memory pictures tray disappearing objects missing thing attention details remember shelf photo items observation teamwork puzzle cooperative',
  },
  mosaic:{
    line:'Piece a picture together at your own pace.',
    section:'Teamwork & strategy',traits:['visual'],
    search:'collaborative puzzle jigsaw landscape tile match group cozy slow relaxed drop in background family kids quiet',
  },
  press:{
    line:'Copy a row of stamps solo or share a phone.',
    section:'Teamwork & strategy',traits:['visual'],
    search:'double stamp pairs duo shared sharing same phone shape pattern match puzzle partner colors colours timing controller gamepad',
  },
}
